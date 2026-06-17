"use client";

import type { CalendarDay } from "@/app/api/calendar/[branchId]/[yearMonth]/route";

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  available:    { bg: "bg-white",     text: "text-gray-900", label: "可预约" },
  "booked-am":  { bg: "bg-amber-50",  text: "text-amber-800", label: "上午已约" },
  "booked-pm":  { bg: "bg-amber-50",  text: "text-amber-800", label: "下午已约" },
  "booked-both":{ bg: "bg-amber-100", text: "text-amber-900", label: "已约满" },
  weekend:      { bg: "bg-gray-100",  text: "text-gray-400", label: "周末" },
  holiday:      { bg: "bg-gray-100",  text: "text-gray-400", label: "节假日" },
  blocked:      { bg: "bg-gray-100",  text: "text-gray-400", label: "不可预约" },
  past:         { bg: "bg-gray-50",   text: "text-gray-300", label: "" },
  "out-of-range":{ bg: "bg-gray-50",  text: "text-gray-300", label: "" },
};

export function DayCell({
  day,
  onClick,
  selectable,
}: {
  day: CalendarDay;
  onClick?: (day: CalendarDay) => void;
  selectable: boolean;
}) {
  const styles = STATUS_STYLES[day.status] ?? STATUS_STYLES["out-of-range"];
  const dayNum = Number(day.date.slice(8, 10));

  return (
    <button
      type="button"
      disabled={!selectable}
      onClick={selectable ? () => onClick?.(day) : undefined}
      title={
        day.status === "blocked" ? day.blockedReason ?? "不可预约" :
        day.status === "holiday" ? day.holidayName ?? "节假日" :
        styles.label
      }
      className={`flex h-20 flex-col items-stretch rounded-md border p-1.5 text-left transition ${
        styles.bg
      } ${styles.text} ${selectable ? "cursor-pointer hover:border-blue-400 hover:ring-1 hover:ring-blue-200" : "cursor-not-allowed"}`}
    >
      <span className="text-sm font-medium">{dayNum}</span>
      <div className="mt-auto flex items-end justify-between text-[10px]">
        <span className="truncate">{styles.label}</span>
        <div className="flex gap-0.5">
          <span className={`inline-block h-2 w-2 rounded-full ${day.amBooked ? "bg-amber-500" : "bg-emerald-400"}`} title={day.amBooked ? "上午已约" : "上午可约"} />
          <span className={`inline-block h-2 w-2 rounded-full ${day.pmBooked ? "bg-amber-500" : "bg-emerald-400"}`} title={day.pmBooked ? "下午已约" : "下午可约"} />
        </div>
      </div>
    </button>
  );
}
