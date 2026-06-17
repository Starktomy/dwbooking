"use client";

import { useEffect, useState } from "react";

type User = { id: string; name: string; employeeId: string; role: string };
type LogItem = {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  payload: string;
  createdAt: string;
  actor: User | null;
};

export function LogsTable({
  users, actions, entities,
}: {
  users: User[];
  actions: string[];
  entities: string[];
}) {
  const [actorId, setActorId] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: LogItem[]; total: number; totalPages: number } | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    const qs = new URLSearchParams();
    if (actorId) qs.set("actorId", actorId);
    if (action) qs.set("action", action);
    if (entity) qs.set("entity", entity);
    qs.set("page", String(page));
    qs.set("pageSize", "20");
    const res = await fetch(`/api/logs?${qs.toString()}`);
    const j = await res.json();
    setData(j);
    setBusy(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page]);

  function applyFilters() { setPage(1); load(); }
  function resetFilters() { setActorId(""); setAction(""); setEntity(""); setPage(1); setTimeout(load, 0); }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-end gap-2 rounded-lg border bg-white p-3">
        <label className="text-sm">
          <div className="text-xs text-gray-500">操作人</div>
          <select className="mt-1 rounded-md border px-3 py-1.5" value={actorId} onChange={(e) => setActorId(e.target.value)}>
            <option value="">全部</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.employeeId})</option>)}
          </select>
        </label>
        <label className="text-sm">
          <div className="text-xs text-gray-500">操作</div>
          <select className="mt-1 rounded-md border px-3 py-1.5" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">全部</option>
            {actions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <div className="text-xs text-gray-500">实体</div>
          <select className="mt-1 rounded-md border px-3 py-1.5" value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">全部</option>
            {entities.map(en => <option key={en} value={en}>{en}</option>)}
          </select>
        </label>
        <div className="flex gap-2">
          <button onClick={applyFilters} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white">应用</button>
          <button onClick={resetFilters} className="rounded-md border px-3 py-1.5 text-sm">重置</button>
        </div>
        <div className="ml-auto text-xs text-gray-500">
          {data ? `共 ${data.total} 条` : "—"}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">时间</th>
              <th className="px-3 py-2">操作人</th>
              <th className="px-3 py-2">操作</th>
              <th className="px-3 py-2">实体</th>
              <th className="px-3 py-2">实体 ID</th>
              <th className="px-3 py-2">详情</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((it) => (
              <tr key={it.id} className="border-t align-top">
                <td className="whitespace-nowrap px-3 py-2 text-xs text-gray-500">{new Date(it.createdAt).toLocaleString("zh-CN")}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  {it.actor ? `${it.actor.name} (${it.actor.employeeId})` : <span className="text-gray-400">—</span>}
                </td>
                <td className="px-3 py-2 font-mono text-xs">{it.action}</td>
                <td className="px-3 py-2">{it.entity}</td>
                <td className="px-3 py-2 font-mono text-xs text-gray-500">{it.entityId.slice(0, 12)}…</td>
                <td className="px-3 py-2 font-mono text-xs text-gray-600">
                  <pre className="max-w-md whitespace-pre-wrap break-words">{prettyPayload(it.payload)}</pre>
                </td>
              </tr>
            ))}
            {!data?.items.length && (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">{busy ? "加载中…" : "暂无记录"}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border px-3 py-1 disabled:opacity-40">‹ 上一页</button>
          <span className="text-gray-500">{page} / {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-md border px-3 py-1 disabled:opacity-40">下一页 ›</button>
        </div>
      )}
    </div>
  );
}

function prettyPayload(s: string): string {
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
}
