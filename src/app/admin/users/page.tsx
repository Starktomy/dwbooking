import { prisma } from "@/lib/db";
import { UsersTable } from "./UsersTable";

export default async function UsersPage() {
  const [users, branches] = await Promise.all([
    prisma.user.findMany({
      orderBy: { employeeId: "asc" },
      select: {
        id: true, employeeId: true, name: true, role: true, branchId: true,
        branch: { select: { id: true, name: true } },
      },
    }),
    prisma.branch.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">用户管理</h2>
      <p className="mt-1 text-sm text-gray-500">添加员工账号、设置角色和所属网点。密码最少 8 位。删除有预约的用户会被拒绝。</p>
      <UsersTable
        initial={users.map(u => ({
          id: u.id, employeeId: u.employeeId, name: u.name, role: u.role,
          branchId: u.branchId, branchName: u.branch?.name ?? null,
        }))}
        branches={branches.map(b => ({ id: b.id, name: b.name }))}
      />
    </div>
  );
}
