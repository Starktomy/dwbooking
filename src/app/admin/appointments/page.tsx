import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { AppointmentsTable } from "@/app/counter/appointments/AppointmentsTable";

export default async function AdminAppointmentsPage() {
  const user = await requireRole("ADMIN");
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  const appts = await prisma.appointment.findMany({
    orderBy: [{ date: "asc" }, { slot: "asc" }],
    include: { branch: { select: { name: true } }, user: { select: { name: true, employeeId: true } } },
  });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">所有预约 (管理)</h2>
      <p className="mt-1 text-sm text-gray-500">管理员可查看并删除所有预约。每一次操作都会记录到审计日志。</p>
      <AppointmentsTable
        role={user.role}
        branches={branches.map(b => ({ id: b.id, name: b.name }))}
        defaultBranchId={null}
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
