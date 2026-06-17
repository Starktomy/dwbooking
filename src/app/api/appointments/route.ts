// Appointments API.
// GET  — own appointments (ACCOUNT_MANAGER, ADMIN). Step 7 extends COUNTER/ADMIN to see all.
// POST — create (ACCOUNT_MANAGER for self, or ADMIN on behalf of any user).
// Validates: window, weekend, holiday, blocked date, double-book (DB unique constraint).

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { appointmentCreate } from "@/lib/validation";
import {
  parseYMD,
  isWeekend,
  isWithinBookingWindow,
  isHolidayOrWeekend,
} from "@/lib/calendar";

const BUSINESS_TYPES = ["账户开立", "存款业务", "贷款业务", "理财业务", "其他"] as const;

export async function GET(req: Request) {
  const auth = await requireRoleApi(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const { searchParams } = new URL(req.url);
  const branchIdFilter = searchParams.get("branchId");
  // Step 7 matrix:
  //   ACCOUNT_MANAGER → only own
  //   COUNTER, ADMIN  → all (optionally filtered by branchId)
  const where =
    auth.user.role === "ACCOUNT_MANAGER"
      ? { userId: auth.user.id }
      : branchIdFilter
        ? { branchId: branchIdFilter }
        : {};
  const list = await prisma.appointment.findMany({
    where,
    orderBy: [{ date: "asc" }, { slot: "asc" }],
    include: { branch: { select: { id: true, name: true } }, user: { select: { id: true, name: true, employeeId: true } } },
  });
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const auth = await requireRoleApi(["ADMIN", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = appointmentCreate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  if (!BUSINESS_TYPES.includes(parsed.data.businessType as typeof BUSINESS_TYPES[number])) {
    return NextResponse.json({ code: "INVALID_BUSINESS_TYPE" }, { status: 400 });
  }

  const date = parseYMD(parsed.data.date);
  if (!isWithinBookingWindow(date)) {
    return NextResponse.json({ code: "OUT_OF_WINDOW", message: "只能预约未来 30 天内的日期" }, { status: 400 });
  }
  if (isWeekend(date)) {
    return NextResponse.json({ code: "WEEKEND", message: "周末不可预约" }, { status: 400 });
  }
  if (await isHolidayOrWeekend(date)) {
    return NextResponse.json({ code: "HOLIDAY", message: "法定节假日不可预约" }, { status: 400 });
  }
  const blocked = await prisma.blockedDate.findUnique({
    where: { branchId_date: { branchId: parsed.data.branchId, date } },
  });
  if (blocked) {
    return NextResponse.json({ code: "BLOCKED", message: `该日已设置为不可预约: ${blocked.reason}` }, { status: 400 });
  }

  try {
    const appt = await prisma.appointment.create({
      data: {
        branchId: parsed.data.branchId,
        userId: auth.user.id,
        date,
        slot: parsed.data.slot,
        businessType: parsed.data.businessType,
        companyName: parsed.data.companyName,
      },
    });
    await writeAudit({
      actor: auth.user,
      action: "CREATE_APPOINTMENT",
      entity: "Appointment",
      entityId: appt.id,
      payload: { branchId: appt.branchId, date: parsed.data.date, slot: appt.slot, businessType: appt.businessType },
    });
    return NextResponse.json(appt, { status: 201 });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "SLOT_TAKEN", message: "该时段已被预约" }, { status: 409 });
    }
    throw e;
  }
}
