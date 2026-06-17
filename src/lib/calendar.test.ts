// Vitest spec for src/lib/calendar.ts
// Run: `npx vitest run src/lib/calendar.test.ts`

import { describe, it, expect } from "vitest";
import {
  fromLocalYMD,
  ymd,
  isWeekend,
  isWithinBookingWindow,
  getDayStatus,
  parseYMD,
  isHolidayOrWeekend,
} from "./calendar";

describe("calendar utilities", () => {
  it("ymd/fromLocalYMD round-trip", () => {
    const d = fromLocalYMD(2026, 7, 15);
    expect(ymd(d)).toBe("2026-07-15");
  });

  it("parseYMD returns UTC midnight of the local day", () => {
    const d = parseYMD("2026-07-15");
    expect(d.toISOString()).toBe("2026-07-15T00:00:00.000Z");
  });

  it("isWeekend detects Sat/Sun", () => {
    expect(isWeekend(new Date("2026-07-18T00:00:00Z"))).toBe(true);
    expect(isWeekend(new Date("2026-07-19T00:00:00Z"))).toBe(true);
    expect(isWeekend(new Date("2026-07-20T00:00:00Z"))).toBe(false);
  });

  it("isWithinBookingWindow respects 30-day window (day 30 inclusive, day 31+ excluded)", () => {
    const now = new Date("2026-07-15T10:00:00Z");
    expect(isWithinBookingWindow(new Date("2026-07-15T00:00:00Z"), now)).toBe(true);
    expect(isWithinBookingWindow(new Date("2026-08-13T00:00:00Z"), now)).toBe(true);
    expect(isWithinBookingWindow(new Date("2026-08-14T00:00:00Z"), now)).toBe(true); // day 30 — inclusive
    expect(isWithinBookingWindow(new Date("2026-08-15T00:00:00Z"), now)).toBe(false); // day 31 — excluded
    expect(isWithinBookingWindow(new Date("2026-07-14T00:00:00Z"), now)).toBe(false); // yesterday
  });

  it("getDayStatus priority: past < blocked < booked-both < booked-am < available", () => {
    const now = new Date("2026-07-15T10:00:00Z");
    const day = new Date("2026-07-20T00:00:00Z");
    expect(getDayStatus({ date: day, now })).toBe("available");
    expect(getDayStatus({ date: day, amBooked: true, pmBooked: true, now })).toBe("booked-both");
    expect(getDayStatus({ date: day, amBooked: true, now })).toBe("booked-am");
    expect(getDayStatus({ date: day, isBlocked: true, amBooked: true, now })).toBe("blocked");
    expect(getDayStatus({ date: new Date("2026-07-14T00:00:00Z"), isBlocked: true, now })).toBe("past");
  });

  it("isHolidayOrWeekend detects 2026-10-01 国庆节 and weekends", async () => {
    expect(await isHolidayOrWeekend(new Date("2026-10-01T00:00:00Z"))).toBe(true);
    expect(await isHolidayOrWeekend(new Date("2026-10-02T00:00:00Z"))).toBe(true);
    expect(await isHolidayOrWeekend(new Date("2026-07-18T00:00:00Z"))).toBe(true);
    expect(await isHolidayOrWeekend(new Date("2026-07-20T00:00:00Z"))).toBe(false);
  });
});
