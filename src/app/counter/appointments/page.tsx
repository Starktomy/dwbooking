import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { AppointmentsTable } from "./AppointmentsTable";

export default async function CounterAppointmentsPage({ searchParams }: { searchParams: { branch?: string } }) {
  const user = await requireRole(["COUNTER", "ADMIN"]);
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  // COUNTER sees their own branch by default; ADMIN sees all.
  const defaultBranch = user.role === "COUNTER" ? user.branchId : (searchParams.branch ?? null);
  const where = defaultBranch ? { branchId: defaultBranch } : {};
  const appts = await prisma.appointment.findMany({
    where,
    orderBy: [{ date: "asc" }, { slot: "asc" }],
    include: { branch: { select: { name: true } }, user: { select: { name: true, employeeId: true } } },
  });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">查看所有预约</h2>
      <p className="mt-1 text-sm text-gray-500">查看各网点的预约情况。柜台只能查看,不能修改。</p>
      <AppointmentsTable
        role={user.role}
        branches={branches.map(b => ({ id: b.id, name: b.name }))}
        defaultBranchId={defaultBranch}
        initial={appts.map(a => ({
          id: a.id,
          date: a.date.toISOString().slice(0, 10),
          slot: a.slot as "AM" | "PM",
          businessType: a.businessType,
          companyName: a.companyName,
          branchName: a.branch.name,
          userName: a.user.name,
          userEmployeeId: a.user.employeeId,
        }))}
      />
    </div>
  );
}
