"use client";

import { useEffect, useState } from "react";
import { DayCell } from "./DayCell";
import type { CalendarDay } from "@/app/api/calendar/[branchId]/[yearMonth]/route";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function todayYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function nextYM(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (m === 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

export function MonthCalendar({
  branchId,
  yearMonth = todayYM(),
  onCellClick,
}: {
  branchId: string;
  yearMonth?: string;
  onCellClick?: (day: CalendarDay) => void;
}) {
  const [data, setData] = useState<CalendarDay[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    fetch(`/api/calendar/${branchId}/${yearMonth}`)
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (cancelled) return;
        if (!ok) { setError(j.message ?? j.code ?? "加载失败"); return; }
        setData(j.days);
      })
      .catch((e) => { if (!cancelled) setError(String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [branchId, yearMonth]);

  const firstDay = new Date(`${yearMonth}-01T00:00:00`);
  const firstDow = firstDay.getDay();
  const cells: (CalendarDay | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  if (data) cells.push(...data);
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
        {WEEKDAYS.map((w, i) => (
          <div key={w} className={i === 0 || i === 6 ? "text-red-500" : ""}>{w}</div>
        ))}
      </div>
      {loading && <div className="rounded-md border bg-white p-8 text-center text-sm text-gray-500">加载中…</div>}
      {error && <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">错误:{error}</div>}
      {data && (
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) =>
            d ? (
              <DayCell
                key={d.date}
                day={d}
                onClick={onCellClick}
                selectable={d.status === "available" || d.status === "booked-am" || d.status === "booked-pm"}
              />
            ) : (
              <div key={`empty-${i}`} className="h-20" />
            )
          )}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-emerald-400" /> 可约</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-amber-500" /> 已约</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded bg-gray-100" /> 周末/节假日/不可预约</span>
      </div>
    </div>
  );
}

export { todayYM, nextYM };
