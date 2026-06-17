"use client";

import { useEffect, useState } from "react";
import type { CalendarDay } from "@/app/api/calendar/[branchId]/[yearMonth]/route";
import { SLOT_LABEL, type Slot } from "@/lib/calendar";

const BUSINESS_TYPES = ["账户开立", "存款业务", "贷款业务", "理财业务", "其他"] as const;

type Appointment = {
  id: string;
  date: string;
  slot: Slot;
  businessType: string;
  companyName: string;
  branchId: string;
};

export function BookingDialog({
  branchId,
  day,
  onClose,
  onSaved,
}: {
  branchId: string;
  day: CalendarDay | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [slot, setSlot] = useState<Slot | "">("");
  const [businessType, setBusinessType] = useState<string>(BUSINESS_TYPES[0]);
  const [companyName, setCompanyName] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!day) return;
    setSlot(day.amBooked && day.pmBooked ? "" : day.amBooked ? "PM" : "AM");
    setBusinessType(BUSINESS_TYPES[0]);
    setCompanyName("");
    setError(null);
  }, [day]);

  if (!day) return null;

  const slotsAvailable: Slot[] = [];
  if (!day.amBooked) slotsAvailable.push("AM");
  if (!day.pmBooked) slotsAvailable.push("PM");

  async function submit() {
    if (!day || !slot || !companyName.trim()) {
      setError("请填写完整信息");
      return;
    }
    setBusy(true); setError(null);
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branchId, date: day.date, slot, businessType, companyName }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.message ?? j.code ?? "预约失败");
      return;
    }
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">新建预约</h3>
        <p className="mt-1 text-sm text-gray-500">日期: {day.date}{day.holidayName ? ` (${day.holidayName})` : ""}</p>
        {day.status === "blocked" && (
          <p className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">该日已被设置为不可预约: {day.blockedReason}</p>
        )}

        {slotsAvailable.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">该日两个时段均已被预约。</p>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block text-sm">
              <span className="font-medium">时段</span>
              <div className="mt-1 flex gap-2">
                {slotsAvailable.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    className={`flex-1 rounded-md border px-3 py-2 text-sm ${
                      slot === s ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {SLOT_LABEL[s]}
                  </button>
                ))}
              </div>
            </label>

            <label className="block text-sm">
              <span className="font-medium">办理业务</span>
              <select className="mt-1 w-full rounded-md border px-3 py-2" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
                {BUSINESS_TYPES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-medium">公司名称</span>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="客户公司全称"
              />
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={onClose} className="rounded-md border px-4 py-1.5 text-sm">取消</button>
              <button onClick={submit} disabled={busy} className="rounded-md bg-blue-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">
                {busy ? "提交中…" : "确认预约"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { BUSINESS_TYPES };
export type { Appointment };
