// Calendar status API. GET /api/calendar/:branchId/:yearMonth
// yearMonth = "YYYY-MM" (e.g. "2026-07").
// Returns the days of that month with their DayStatus.
// Days outside the booking window get status "out-of-range".
// Days before today are excluded (returned as "out-of-range" — past days are not navigable).
//
// Auth: any signed-in user. The branchId must match a real branch. No mutation.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import {
  fromLocalYMD,
  ymd,
  isWeekend,
  isWithinBookingWindow,
  getDayStatus,
  getChineseHolidayName,
  type DayStatus,
} from "@/lib/calendar";

export type CalendarDay = {
  date: string;
  status: DayStatus | "out-of-range";
  amBooked: boolean;
  pmBooked: boolean;
  holidayName: string | null;
  blockedReason: string | null;
};

export async function GET(
  _req: Request,
  { params }: { params: { branchId: string; yearMonth: string } }
) {
  const auth = await requireRoleApi(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;

  const m = params.yearMonth.match(/^(\d{4})-(\d{2})$/);
  if (!m) return NextResponse.json({ code: "BAD_YEARMONTH" }, { status: 400 });
  const year = Number(m[1]);
  const month1to12 = Number(m[2]);
  if (month1to12 < 1 || month1to12 > 12) {
    return NextResponse.json({ code: "BAD_YEARMONTH" }, { status: 400 });
  }
  const branch = await prisma.branch.findUnique({ where: { id: params.branchId } });
  if (!branch) return NextResponse.json({ code: "BRANCH_NOT_FOUND" }, { status: 404 });

  const first = fromLocalYMD(year, month1to12, 1);
  const nextMonth = month1to12 === 12 ? fromLocalYMD(year + 1, 1, 1) : fromLocalYMD(year, month1to12 + 1, 1);
  const daysInMonth = Math.round((nextMonth.getTime() - first.getTime()) / 86400000);

  const appts = await prisma.appointment.findMany({
    where: { branchId: params.branchId, date: { gte: first, lt: nextMonth } },
    select: { date: true, slot: true },
  });
  const blocks = await prisma.blockedDate.findMany({
    where: { branchId: params.branchId, date: { gte: first, lt: nextMonth } },
    select: { date: true, reason: true },
  });

  const apptsByDate = new Map<string, { am: boolean; pm: boolean }>();
  for (const a of appts) {
    const key = ymd(a.date);
    const e = apptsByDate.get(key) ?? { am: false, pm: false };
    if (a.slot === "AM") e.am = true;
    if (a.slot === "PM") e.pm = true;
    apptsByDate.set(key, e);
  }
  const blocksByDate = new Map<string, string>();
  for (const b of blocks) blocksByDate.set(ymd(b.date), b.reason);

  const today = new Date();
  const out: CalendarDay[] = [];
  for (let i = 0; i < daysInMonth; i++) {
    const d = fromLocalYMD(year, month1to12, i + 1);
    const key = ymd(d);
    const amBooked = apptsByDate.get(key)?.am ?? false;
    const pmBooked = apptsByDate.get(key)?.pm ?? false;
    const blockedReason = blocksByDate.get(key) ?? null;
    const isBlocked = blockedReason !== null;

    let status: DayStatus | "out-of-range";
    if (!isWithinBookingWindow(d, today)) {
      status = "out-of-range";
    } else if (isWeekend(d)) {
      status = "weekend";
    } else {
      const baseStatus = getDayStatus({ date: d, isBlocked, amBooked, pmBooked, now: today });
      if (baseStatus === "available") {
        const isHoliday = (await getChineseHolidayName(d)) !== null;
        status = isHoliday ? "holiday" : "available";
      } else {
        status = baseStatus;
      }
    }

    out.push({
      date: key,
      status,
      amBooked,
      pmBooked,
      holidayName: await getChineseHolidayName(d),
      blockedReason,
    });
  }

  return NextResponse.json({
    branchId: params.branchId,
    yearMonth: params.yearMonth,
    days: out,
  });
}
