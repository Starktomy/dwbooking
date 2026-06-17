"use client";

import { useState } from "react";
import { MonthCalendar, todayYM, nextYM } from "@/components/MonthCalendar";
import { BookingDialog } from "@/components/BookingDialog";
import type { CalendarDay } from "@/app/api/calendar/[branchId]/[yearMonth]/route";

export function CalendarPage({ branchId }: { branchId: string }) {
  const [ym, setYm] = useState(todayYM());
  const [pending, setPending] = useState<CalendarDay | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  function handleClick(d: CalendarDay) {
    setPending(d);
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
      <MonthCalendar key={reloadKey} branchId={branchId} yearMonth={ym} onCellClick={handleClick} />
      <BookingDialog
        branchId={branchId}
        day={pending}
        onClose={() => setPending(null)}
        onSaved={() => setReloadKey((k) => k + 1)}
      />
    </div>
  );
}
