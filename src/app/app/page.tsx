import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { BranchTabs } from "@/components/BranchTabs";
import { CalendarPage } from "./CalendarPage";

export default async function AppHome({ searchParams }: { searchParams: { branch?: string } }) {
  const user = await requireRole(["ACCOUNT_MANAGER", "ADMIN"]);
  // All account managers (and admins) can book at any branch. The user's `branchId`
  // field is informational/legacy (still required on the user record for display),
  // but does NOT restrict which branches they may book.
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });

  const activeId = searchParams.branch ?? user.branchId ?? branches[0]?.id ?? "";
  return (
    <div>
      <BranchTabs branches={branches.map((b) => ({ id: b.id, name: b.name }))} activeId={activeId} />
      <div className="p-6">
        <h2 className="text-lg font-semibold">预约日历</h2>
        <p className="mt-1 text-sm text-gray-500">点击绿色圆点对应的日期进行预约。周末、节假日、不可预约日为灰色。</p>
        {branches.length > 0 && activeId && <CalendarPage branchId={activeId} />}
        {branches.length === 0 && <p className="mt-4 text-sm text-gray-500">您尚未关联网点,请联系管理员。</p>}
      </div>
    </div>
  );
}
