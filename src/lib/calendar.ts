// Pure utilities for date / slot / status logic.
// Used by API routes (validation) and the calendar UI (rendering).
//
// Date convention:
//   * Database stores UTC midnight of the LOCAL calendar day (Asia/Shanghai by default).
//   * `toLocalDay(date)` returns the LOCAL day-stripped Date for a given instant.
//   * `fromLocalYMD(y, m, d)` returns the UTC midnight of the given local day.
//   * Reading back: `day.date.toISOString().slice(0, 10)` yields the local Y-M-D string.

import { addDays, isWeekend as dfIsWeekend, startOfDay } from "date-fns";
import ChineseHolidays from "chinese-holidays";

export const SLOTS = ["AM", "PM"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABEL: Record<Slot, string> = {
  AM: "上午 09:00–12:00",
  PM: "下午 13:30–17:00",
};

/** Strip time-of-day in the server's LOCAL timezone. */
export function toLocalDay(date: Date): Date {
  return startOfDay(date);
}

/** Build a Date that represents UTC midnight of the given local Y/M/D. */
export function fromLocalYMD(y: number, m1to12: number, d: number): Date {
  return new Date(Date.UTC(y, m1to12 - 1, d));
}

/** Y-M-D string of a Date interpreted in the server's local timezone. */
export function ymd(date: Date): string {
  // The Date in the DB is UTC midnight of the local day, so .toISOString().slice(0,10)
  // gives the local Y-M-D regardless of the server's TZ setting.
  return date.toISOString().slice(0, 10);
}

/** Parse a Y-M-D string into the UTC-midnight Date. */
export function parseYMD(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Invalid YMD: ${s}`);
  return new Date(Date.UTC(y, m - 1, d));
}

export const BOOKING_WINDOW_DAYS = 30;

export function isWeekend(date: Date): boolean {
  return dfIsWeekend(date);
}

export function isWithinBookingWindow(date: Date, now: Date = new Date()): boolean {
  const today = toLocalDay(now);
  const max = addDays(today, BOOKING_WINDOW_DAYS);
  const day = toLocalDay(date);
  return day.getTime() >= today.getTime() && day.getTime() <= max.getTime();
}

// Cached holiday book (loading is async).
let holidayBookPromise: Promise<Awaited<ReturnType<typeof ChineseHolidays.ready>>> | null = null;
function holidayBook() {
  if (!holidayBookPromise) holidayBookPromise = ChineseHolidays.ready();
  return holidayBookPromise;
}

export async function getChineseHolidayName(date: Date): Promise<string | null> {
  const book = await holidayBook();
  const iso = ymd(date);
  const events = book.all() as Array<{ name: string; range: [string, string] }>;
  for (const e of events) {
    const [startStr, endStr] = e.range;
    if (iso >= startStr && iso <= endStr) return e.name;
  }
  return null;
}

/** Returns true if the date is a Chinese statutory holiday OR a weekend. */
export async function isHolidayOrWeekend(date: Date): Promise<boolean> {
  if (isWeekend(date)) return true;
  return (await getChineseHolidayName(date)) !== null;
}

export type DayStatus =
  | "past"
  | "weekend"
  | "holiday"
  | "blocked"
  | "booked-both"
  | "booked-am"
  | "booked-pm"
  | "available";

/** Compute the day's status. Pure function over the inputs. */
export function getDayStatus(args: {
  date: Date;
  isBlocked?: boolean;
  amBooked?: boolean;
  pmBooked?: boolean;
  now?: Date;
}): DayStatus {
  const now = args.now ?? new Date();
  if (toLocalDay(args.date).getTime() < toLocalDay(now).getTime()) return "past";
  if (args.isBlocked) return "blocked";
  if (args.amBooked && args.pmBooked) return "booked-both";
  if (args.amBooked) return "booked-am";
  if (args.pmBooked) return "booked-pm";
  return "available";
}
