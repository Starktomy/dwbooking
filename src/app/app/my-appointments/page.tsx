import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { MyAppointmentsTable } from "./MyAppointmentsTable";

export default async function MyAppointmentsPage() {
  const user = await requireRole(["ACCOUNT_MANAGER", "ADMIN"]);
  const appts = await prisma.appointment.findMany({
    where: { userId: user.id },
    orderBy: [{ date: "asc" }, { slot: "asc" }],
    include: { branch: { select: { name: true } } },
  });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">我的预约</h2>
      <p className="mt-1 text-sm text-gray-500">查看、编辑、取消您已提交的预约。</p>
      <MyAppointmentsTable
        initial={appts.map(a => ({
          id: a.id,
          date: a.date.toISOString().slice(0, 10),
          slot: a.slot as "AM" | "PM",
          businessType: a.businessType,
          companyName: a.companyName,
          branchName: a.branch.name,
        }))}
      />
    </div>
  );
}
