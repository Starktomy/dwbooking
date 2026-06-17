import { prisma } from "@/lib/db";
import { BranchesTable } from "./BranchesTable";

export default async function BranchesPage() {
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">网点管理</h2>
      <p className="mt-1 text-sm text-gray-500">添加、重命名或删除网点。删除有预约/用户的网点会被拒绝。</p>
      <BranchesTable initial={branches.map(b => ({ id: b.id, name: b.name, address: b.address ?? "" }))} />
    </div>
  );
}
