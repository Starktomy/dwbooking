// Admin dashboard. Quick stats and links to the management pages.

import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function AdminHome() {
  const [users, branches, appts, blocked, recent] = await Promise.all([
    prisma.user.count(),
    prisma.branch.count(),
    prisma.appointment.count(),
    prisma.blockedDate.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const stats = [
    { label: "用户", value: users, href: "/admin/users" },
    { label: "网点", value: branches, href: "/admin/branches" },
    { label: "预约", value: appts, href: null },
    { label: "不可预约日", value: blocked, href: null },
  ];

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-xl font-semibold">仪表盘</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border bg-white p-4">
            <div className="text-sm text-gray-500">{s.label}</div>
            <div className="mt-1 text-2xl font-semibold">{s.value}</div>
            {s.href && <Link href={s.href} className="mt-2 inline-block text-xs text-blue-600 hover:underline">管理 →</Link>}
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-700">最近 10 条审计日志</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-500">
              <tr>
                <th className="px-3 py-2">时间</th>
                <th className="px-3 py-2">操作</th>
                <th className="px-3 py-2">实体</th>
                <th className="px-3 py-2">实体 ID</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 text-xs text-gray-500">{new Date(r.createdAt).toLocaleString("zh-CN")}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.action}</td>
                  <td className="px-3 py-2">{r.entity}</td>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{r.entityId.slice(0, 12)}…</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">暂无记录</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-gray-500">完整审计日志查看器在 Step 7 中构建。</p>
      </div>
    </div>
  );
}
