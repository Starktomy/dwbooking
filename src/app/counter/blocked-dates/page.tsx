import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { BlockedDatesTable } from "./BlockedDatesTable";

export default async function BlockedDatesPage() {
  const user = await requireRole(["ADMIN", "COUNTER"]);
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  const list = await prisma.blockedDate.findMany({
    where: user.role === "COUNTER" ? { branchId: user.branchId ?? "_none_" } : {},
    orderBy: { date: "asc" },
    include: { branch: { select: { name: true } } },
  });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">设置不可预约日</h2>
      <p className="mt-1 text-sm text-gray-500">选择未来 30 天内的工作日,填写原因。周末和法定节假日已是灰色,无需设置。</p>
      <BlockedDatesTable
        userBranchId={user.branchId}
        userRole={user.role}
        branches={branches.map(b => ({ id: b.id, name: b.name }))}
        initial={list.map(bd => ({
          id: bd.id, branchId: bd.branchId, branchName: bd.branch.name,
          date: bd.date.toISOString().slice(0, 10), reason: bd.reason,
        }))}
      />
    </div>
  );
}
