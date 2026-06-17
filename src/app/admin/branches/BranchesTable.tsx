"use client";

import { useState } from "react";

type Branch = { id: string; name: string; address: string };

export function BranchesTable({ initial }: { initial: Branch[] }) {
  const [rows, setRows] = useState(initial);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!name.trim()) return;
    setBusy(true); setError(null);
    const res = await fetch("/api/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, address: address || null }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.message ?? "创建失败");
      return;
    }
    const b = await res.json();
    setRows((r) => [...r, { id: b.id, name: b.name, address: b.address ?? "" }].sort((a, b) => a.name.localeCompare(b.name)));
    setName(""); setAddress("");
  }

  async function rename(b: Branch) {
    const newName = prompt("新名称", b.name);
    if (!newName || newName === b.name) return;
    const res = await fetch(`/api/branches/${b.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, address: b.address || null }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "更新失败"); return; }
    const upd = await res.json();
    setRows((rs) => rs.map((r) => r.id === b.id ? { id: upd.id, name: upd.name, address: upd.address ?? "" } : r));
  }

  async function remove(b: Branch) {
    if (!confirm(`删除网点 "${b.name}"?`)) return;
    const res = await fetch(`/api/branches/${b.id}`, { method: "DELETE" });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "删除失败"); return; }
    setRows((rs) => rs.filter((r) => r.id !== b.id));
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-end gap-2 rounded-lg border bg-white p-4">
        <label className="text-sm">
          <div className="text-xs text-gray-500">名称</div>
          <input className="mt-1 rounded-md border px-3 py-1.5" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-sm">
          <div className="text-xs text-gray-500">地址</div>
          <input className="mt-1 rounded-md border px-3 py-1.5" value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <button onClick={add} disabled={busy} className="rounded-md bg-blue-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">添加</button>
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr><th className="px-3 py-2">名称</th><th className="px-3 py-2">地址</th><th className="px-3 py-2 w-40">操作</th></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t">
                <td className="px-3 py-2 font-medium">{b.name}</td>
                <td className="px-3 py-2 text-gray-600">{b.address || "—"}</td>
                <td className="px-3 py-2 space-x-2">
                  <button onClick={() => rename(b)} className="text-blue-600 hover:underline">编辑</button>
                  <button onClick={() => remove(b)} className="text-red-600 hover:underline">删除</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={3} className="px-3 py-6 text-center text-gray-400">暂无网点</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
