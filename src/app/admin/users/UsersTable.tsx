"use client";

import { useState } from "react";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/roles";

type User = {
  id: string; employeeId: string; name: string; role: string;
  branchId: string | null; branchName: string | null;
};
type Branch = { id: string; name: string };

export function UsersTable({ initial, branches }: { initial: User[]; branches: Branch[] }) {
  const [rows, setRows] = useState(initial);

  const [employeeId, setEmployeeId] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("ACCOUNT_MANAGER");
  const [branchId, setBranchId] = useState<string>(branches[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add() {
    setError(null); setBusy(true);
    const body = {
      employeeId, name, password, role,
      branchId: role === "ADMIN" ? null : (branchId || null),
    };
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.message ?? "创建失败");
      return;
    }
    const u = await res.json();
    const branchName = branches.find(b => b.id === u.branchId)?.name ?? null;
    setRows((rs) => [...rs, { ...u, branchName }].sort((a, b) => a.employeeId.localeCompare(b.employeeId)));
    setEmployeeId(""); setName(""); setPassword("");
  }

  async function changeRole(u: User, newRole: Role) {
    const newBranch = newRole === "ADMIN" ? null : (u.branchId ?? branches[0]?.id ?? null);
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole, branchId: newBranch }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "更新失败"); return; }
    const upd = await res.json();
    const branchName = branches.find(b => b.id === upd.branchId)?.name ?? null;
    setRows((rs) => rs.map(r => r.id === u.id ? { ...upd, branchName } : r));
  }

  async function remove(u: User) {
    if (!confirm(`删除工号 ${u.employeeId} (${u.name})?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (!res.ok) { const j = await res.json().catch(() => ({})); alert(j.message ?? "删除失败"); return; }
    setRows((rs) => rs.filter((r) => r.id !== u.id));
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-1 gap-2 rounded-lg border bg-white p-4 md:grid-cols-6">
        <label className="text-sm md:col-span-1">
          <div className="text-xs text-gray-500">工号</div>
          <input className="mt-1 w-full rounded-md border px-3 py-1.5" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="数字 4-12 位" />
        </label>
        <label className="text-sm md:col-span-1">
          <div className="text-xs text-gray-500">姓名</div>
          <input className="mt-1 w-full rounded-md border px-3 py-1.5" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-sm md:col-span-1">
          <div className="text-xs text-gray-500">密码</div>
          <input type="password" className="mt-1 w-full rounded-md border px-3 py-1.5" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="≥ 8 位" />
        </label>
        <label className="text-sm md:col-span-1">
          <div className="text-xs text-gray-500">角色</div>
          <select className="mt-1 w-full rounded-md border px-3 py-1.5" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        <label className="text-sm md:col-span-1">
          <div className="text-xs text-gray-500">网点</div>
          <select className="mt-1 w-full rounded-md border px-3 py-1.5" value={branchId} disabled={role === "ADMIN"} onChange={(e) => setBranchId(e.target.value)}>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <div className="md:col-span-1 flex items-end">
          <button onClick={add} disabled={busy} className="w-full rounded-md bg-blue-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">添加</button>
        </div>
        {error && <div className="md:col-span-6 text-sm text-red-600">{error}</div>}
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">工号</th>
              <th className="px-3 py-2">姓名</th>
              <th className="px-3 py-2">角色</th>
              <th className="px-3 py-2">网点</th>
              <th className="px-3 py-2 w-32">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="px-3 py-2 font-mono">{u.employeeId}</td>
                <td className="px-3 py-2">{u.name}</td>
                <td className="px-3 py-2">
                  <select
                    className="rounded border px-2 py-1 text-xs"
                    value={u.role}
                    onChange={(e) => changeRole(u, e.target.value as Role)}
                  >
                    {ROLES.map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                </td>
                <td className="px-3 py-2 text-gray-600">{u.branchName ?? "—"}</td>
                <td className="px-3 py-2">
                  <button onClick={() => remove(u)} className="text-red-600 hover:underline">删除</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-gray-400">暂无用户</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
