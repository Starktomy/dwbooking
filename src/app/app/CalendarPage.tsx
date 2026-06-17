"use client";

import { useState } from "react";
import { MonthCalendar, todayYM, nextYM } from "@/components/MonthCalendar";
import type { CalendarDay } from "@/app/api/calendar/[branchId]/[yearMonth]/route";

export function CalendarPage({ branchId }: { branchId: string }) {
  const [ym, setYm] = useState(todayYM());
  const [pending, setPending] = useState<CalendarDay | null>(null);

  function handleClick(d: CalendarDay) {
    setPending(d);
    // Step 6 will replace this with a real BookingDialog.
    alert(`点击了 ${d.date} (状态:${d.status})。预约表单在 Step 6 中实现。`);
  }

  const cur = todayYM();
  const nxt = nextYM(cur);
  const canPrev = false;
  const canNext = ym === cur;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">{ym}</div>
        <div className="space-x-2">
          <button
            disabled={!canPrev}
            onClick={() => setYm(ym)}
            className="rounded-md border px-3 py-1 text-sm disabled:opacity-40"
          >
            ‹ 上一月
          </button>
          <button
            disabled={!canNext}
            onClick={() => setYm(nxt)}
            className="rounded-md border px-3 py-1 text-sm disabled:opacity-40"
          >
            下一月 ›
          </button>
        </div>
      </div>
      <MonthCalendar branchId={branchId} yearMonth={ym} onCellClick={handleClick} />
      {pending && (
        <div className="rounded-md border bg-blue-50 p-3 text-xs text-blue-700">
          已选 {pending.date} — 等 Step 6 接入预约对话框。
        </div>
      )}
    </div>
  );
}
