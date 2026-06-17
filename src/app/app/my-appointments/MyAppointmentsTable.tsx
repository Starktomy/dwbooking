"use client";

import { useState } from "react";
import { SLOT_LABEL, type Slot } from "@/lib/calendar";

type Appt = {
  id: string;
  date: string;
  slot: Slot;
  businessType: string;
  companyName: string;
  branchName: string;
};

const BUSINESS_TYPES = ["账户开立", "存款业务", "贷款业务", "理财业务", "其他"] as const;

export function MyAppointmentsTable({ initial }: { initial: Appt[] }) {
  const [rows, setRows] = useState(initial);

  async function remove(a: Appt) {
    if (!confirm(`取消 ${a.date} ${SLOT_LABEL[a.slot]} 的预约?`)) return;
    const res = await fetch(`/api/appointments/${a.id}`, { method: "DELETE" });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "取消失败"); return; }
    setRows((rs) => rs.filter((r) => r.id !== a.id));
  }

  async function changeBusinessType(a: Appt, newType: string) {
    const res = await fetch(`/api/appointments/${a.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessType: newType }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "更新失败"); return; }
    setRows((rs) => rs.map((r) => r.id === a.id ? { ...r, businessType: newType } : r));
  }

  async function changeCompanyName(a: Appt, newName: string) {
    if (newName === a.companyName) return;
    const res = await fetch(`/api/appointments/${a.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyName: newName }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "更新失败"); return; }
    setRows((rs) => rs.map((r) => r.id === a.id ? { ...r, companyName: newName } : r));
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs text-gray-500">
          <tr>
            <th className="px-3 py-2">日期</th>
            <th className="px-3 py-2">时段</th>
            <th className="px-3 py-2">网点</th>
            <th className="px-3 py-2">业务类型</th>
            <th className="px-3 py-2">公司名称</th>
            <th className="px-3 py-2 w-24">操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className="border-t">
              <td className="px-3 py-2 font-mono">{a.date}</td>
              <td className="px-3 py-2">{SLOT_LABEL[a.slot]}</td>
              <td className="px-3 py-2 text-gray-600">{a.branchName}</td>
              <td className="px-3 py-2">
                <select className="rounded border px-2 py-1 text-xs" value={a.businessType} onChange={(e) => changeBusinessType(a, e.target.value)}>
                  {BUSINESS_TYPES.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </td>
              <td className="px-3 py-2">
                <input
                  className="w-full rounded border px-2 py-1 text-sm"
                  defaultValue={a.companyName}
                  onBlur={(e) => changeCompanyName(a, e.target.value)}
                />
              </td>
              <td className="px-3 py-2">
                <button onClick={() => remove(a)} className="text-red-600 hover:underline">取消</button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">暂无预约</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
