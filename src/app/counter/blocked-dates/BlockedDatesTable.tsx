"use client";

import { useState } from "react";
import type { Role } from "@/lib/roles";

type BlockedDate = { id: string; branchId: string; branchName: string; date: string; reason: string };
type Branch = { id: string; name: string };

function nextWorkdays(): string[] {
  const out: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i <= 30 && out.length < 22; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function BlockedDatesTable({
  userBranchId, userRole, branches, initial,
}: {
  userBranchId: string | null;
  userRole: Role;
  branches: Branch[];
  initial: BlockedDate[];
}) {
  const [rows, setRows] = useState(initial);
  const [branchId, setBranchId] = useState<string>(userRole === "COUNTER" ? (userBranchId ?? "") : (branches[0]?.id ?? ""));
  const [date, setDate] = useState<string>(nextWorkdays()[0] ?? "");
  const [reason, setReason] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const workdays = nextWorkdays();

  async function add() {
    if (!date || !reason.trim()) return;
    setBusy(true); setError(null);
    const res = await fetch("/api/blocked-dates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branchId, date, reason }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.message ?? "添加失败");
      return;
    }
    const bd = await res.json();
    const branchName = branches.find(b => b.id === bd.branchId)?.name ?? "";
    setRows((rs) => [...rs, {
      id: bd.id, branchId: bd.branchId, branchName,
      date: bd.date.toISOString().slice(0, 10), reason: bd.reason,
    }].sort((a, b) => a.date.localeCompare(b.date)));
    setReason("");
  }

  async function remove(bd: BlockedDate) {
    if (!confirm(`解除 ${bd.date} 的不可预约?`)) return;
    const res = await fetch(`/api/blocked-dates/${bd.id}`, { method: "DELETE" });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "删除失败"); return; }
    setRows((rs) => rs.filter((r) => r.id !== bd.id));
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-1 gap-2 rounded-lg border bg-white p-4 md:grid-cols-4">
        {userRole !== "COUNTER" && (
          <label className="text-sm">
            <div className="text-xs text-gray-500">网点</div>
            <select className="mt-1 w-full rounded-md border px-3 py-1.5" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm">
          <div className="text-xs text-gray-500">日期 (仅工作日)</div>
          <select className="mt-1 w-full rounded-md border px-3 py-1.5" value={date} onChange={(e) => setDate(e.target.value)}>
            {workdays.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-sm md:col-span-2">
          <div className="text-xs text-gray-500">原因</div>
          <input className="mt-1 w-full rounded-md border px-3 py-1.5" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="例如:系统维护" />
        </label>
        <div className="md:col-span-4 flex justify-end">
          <button onClick={add} disabled={busy} className="rounded-md bg-blue-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">添加</button>
        </div>
        {error && <div className="md:col-span-4 text-sm text-red-600">{error}</div>}
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">网点</th>
              <th className="px-3 py-2">日期</th>
              <th className="px-3 py-2">原因</th>
              <th className="px-3 py-2 w-24">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((bd) => (
              <tr key={bd.id} className="border-t">
                <td className="px-3 py-2">{bd.branchName}</td>
                <td className="px-3 py-2 font-mono">{bd.date}</td>
                <td className="px-3 py-2">{bd.reason}</td>
                <td className="px-3 py-2">
                  <button onClick={() => remove(bd)} className="text-red-600 hover:underline">解除</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">暂无不可预约日</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
