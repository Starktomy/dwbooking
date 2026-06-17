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
  userName: string;
  userEmployeeId: string;
};

export function AppointmentsTable({
  role,
  branches,
  defaultBranchId,
  initial,
}: {
  role: string;
  branches: { id: string; name: string }[];
  defaultBranchId: string | null;
  initial: Appt[];
}) {
  const [branchId, setBranchId] = useState<string | "all">(defaultBranchId ?? "all");
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    const q = branchId === "all" ? "" : `?branchId=${branchId}`;
    const res = await fetch(`/api/appointments${q}`);
    const data = await res.json();
    setRows(data.map((a: { id: string; date: string; slot: Slot; businessType: string; companyName: string; branch: { name: string }; user: { name: string; employeeId: string } }) => ({
      id: a.id,
      date: a.date.slice(0, 10),
      slot: a.slot,
      businessType: a.businessType,
      companyName: a.companyName,
      branchName: a.branch.name,
      userName: a.user.name,
      userEmployeeId: a.user.employeeId,
    })));
    setBusy(false);
  }

  async function remove(a: Appt) {
    if (!confirm(`删除 ${a.date} ${SLOT_LABEL[a.slot]} ${a.userName} 的预约?`)) return;
    const res = await fetch(`/api/appointments/${a.id}`, { method: "DELETE" });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "删除失败"); return; }
    setRows((rs) => rs.filter((r) => r.id !== a.id));
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-end gap-3">
        <label className="text-sm">
          <div className="text-xs text-gray-500">筛选网点</div>
          <select className="mt-1 rounded-md border px-3 py-1.5" value={branchId} onChange={(e) => setBranchId(e.target.value as string)}>
            {role === "ADMIN" && <option value="all">全部网点</option>}
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <button onClick={load} disabled={busy} className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-50">
          {busy ? "加载中…" : "刷新"}
        </button>
        <span className="text-xs text-gray-500">共 {rows.length} 条</span>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">日期</th>
              <th className="px-3 py-2">时段</th>
              <th className="px-3 py-2">网点</th>
              <th className="px-3 py-2">预约人</th>
              <th className="px-3 py-2">业务</th>
              <th className="px-3 py-2">公司</th>
              {role === "ADMIN" && <th className="px-3 py-2 w-20">操作</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="px-3 py-2 font-mono">{a.date}</td>
                <td className="px-3 py-2">{SLOT_LABEL[a.slot]}</td>
                <td className="px-3 py-2">{a.branchName}</td>
                <td className="px-3 py-2">{a.userName} <span className="text-xs text-gray-500">({a.userEmployeeId})</span></td>
                <td className="px-3 py-2">{a.businessType}</td>
                <td className="px-3 py-2">{a.companyName}</td>
                {role === "ADMIN" && (
                  <td className="px-3 py-2">
                    <button onClick={() => remove(a)} className="text-red-600 hover:underline">删除</button>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={role === "ADMIN" ? 7 : 6} className="px-3 py-6 text-center text-gray-400">暂无预约</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
