// Blocked-dates API. GET = any authed; POST = COUNTER/ADMIN.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { blockedDateCreate } from "@/lib/validation";
import { parseYMD, isWeekend, isWithinBookingWindow } from "@/lib/calendar";

export async function GET(req: Request) {
  const auth = await requireRoleApi(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get("branchId") ?? auth.user.branchId ?? undefined;
  const where = branchId ? { branchId } : {};
  const list = await prisma.blockedDate.findMany({
    where,
    orderBy: { date: "asc" },
    include: { branch: { select: { name: true } } },
  });
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const auth = await requireRoleApi(["ADMIN", "COUNTER"]);
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = blockedDateCreate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  // COUNTER can only block dates in their own branch.
  if (auth.user.role === "COUNTER" && parsed.data.branchId !== auth.user.branchId) {
    return NextResponse.json({ code: "CROSS_BRANCH_FORBIDDEN" }, { status: 403 });
  }
  const date = parseYMD(parsed.data.date);
  if (!isWithinBookingWindow(date)) {
    return NextResponse.json({ code: "OUT_OF_WINDOW", message: "只能设置未来 30 天内的日期" }, { status: 400 });
  }
  if (isWeekend(date)) {
    return NextResponse.json({ code: "WEEKEND", message: "周末不可设置(已经是灰色)" }, { status: 400 });
  }
  try {
    const bd = await prisma.blockedDate.create({
      data: {
        branchId: parsed.data.branchId,
        date,
        reason: parsed.data.reason,
        createdBy: auth.user.id,
      },
    });
    await writeAudit({
      actor: auth.user,
      action: "CREATE_BLOCKED_DATE",
      entity: "BlockedDate",
      entityId: bd.id,
      payload: { branchId: bd.branchId, date: parsed.data.date, reason: bd.reason },
    });
    return NextResponse.json(bd, { status: 201 });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "DUPLICATE" }, { status: 409 });
    }
    throw e;
  }
}
