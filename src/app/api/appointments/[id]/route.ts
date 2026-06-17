// Appointments [id] API. PUT/DELETE — owner only (ADMIN override in Step 7).
// PUT re-runs full validation if date or slot changes.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { appointmentUpdate } from "@/lib/validation";
import {
  parseYMD,
  isWeekend,
  isWithinBookingWindow,
  isHolidayOrWeekend,
} from "@/lib/calendar";

const BUSINESS_TYPES = ["账户开立", "存款业务", "贷款业务", "理财业务", "其他"] as const;

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi(["ADMIN", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = appointmentUpdate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  if (parsed.data.businessType && !BUSINESS_TYPES.includes(parsed.data.businessType as typeof BUSINESS_TYPES[number])) {
    return NextResponse.json({ code: "INVALID_BUSINESS_TYPE" }, { status: 400 });
  }

  const existing = await prisma.appointment.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  // Step 7: ADMIN can edit any appointment; ACCOUNT_MANAGER only own.
  if (auth.user.role !== "ADMIN" && existing.userId !== auth.user.id) {
    return NextResponse.json({ code: "FORBIDDEN", message: "只能修改自己的预约" }, { status: 403 });
  }

  // If date or slot is changing, re-validate.
  const newDate = parsed.data.date ? parseYMD(parsed.data.date) : existing.date;
  const newSlot = parsed.data.slot ?? existing.slot;
  if (newDate.getTime() !== existing.date.getTime() || newSlot !== existing.slot) {
    if (!isWithinBookingWindow(newDate)) {
      return NextResponse.json({ code: "OUT_OF_WINDOW" }, { status: 400 });
    }
    if (isWeekend(newDate)) {
      return NextResponse.json({ code: "WEEKEND" }, { status: 400 });
    }
    if (await isHolidayOrWeekend(newDate)) {
      return NextResponse.json({ code: "HOLIDAY" }, { status: 400 });
    }
    const blocked = await prisma.blockedDate.findUnique({
      where: { branchId_date: { branchId: existing.branchId, date: newDate } },
    });
    if (blocked) {
      return NextResponse.json({ code: "BLOCKED", message: `该日已设置为不可预约: ${blocked.reason}` }, { status: 400 });
    }
  }

  try {
    const appt = await prisma.appointment.update({
      where: { id: params.id },
      data: {
        date: parsed.data.date ? newDate : undefined,
        slot: parsed.data.slot,
        businessType: parsed.data.businessType,
        companyName: parsed.data.companyName,
      },
    });
    await writeAudit({
      actor: auth.user,
      action: "UPDATE_APPOINTMENT",
      entity: "Appointment",
      entityId: appt.id,
      payload: {
        date: appt.date.toISOString().slice(0, 10),
        slot: appt.slot,
        businessType: appt.businessType,
        companyName: appt.companyName,
        override: auth.user.role === "ADMIN" && appt.userId !== auth.user.id ? "admin override" : undefined,
      },
    });
    return NextResponse.json(appt);
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "SLOT_TAKEN" }, { status: 409 });
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi(["ADMIN", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const existing = await prisma.appointment.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  if (auth.user.role !== "ADMIN" && existing.userId !== auth.user.id) {
    return NextResponse.json({ code: "FORBIDDEN", message: "只能取消自己的预约" }, { status: 403 });
  }
  await prisma.appointment.delete({ where: { id: params.id } });
  await writeAudit({
    actor: auth.user,
    action: "DELETE_APPOINTMENT",
    entity: "Appointment",
    entityId: params.id,
    payload: {
      date: existing.date.toISOString().slice(0, 10),
      slot: existing.slot,
      override: auth.user.role === "ADMIN" && existing.userId !== auth.user.id ? "admin override" : undefined,
    },
  });
  return NextResponse.json({ ok: true });
}
