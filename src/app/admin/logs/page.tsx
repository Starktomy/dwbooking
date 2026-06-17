import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/require-role";
import { LogsTable } from "./LogsTable";

const AUDIT_ACTIONS = [
  "CREATE_BRANCH", "UPDATE_BRANCH", "DELETE_BRANCH",
  "CREATE_USER", "UPDATE_USER", "DELETE_USER",
  "CREATE_BLOCKED_DATE", "DELETE_BLOCKED_DATE",
  "CREATE_APPOINTMENT", "UPDATE_APPOINTMENT", "DELETE_APPOINTMENT",
] as const;

const ENTITIES = ["Branch", "User", "BlockedDate", "Appointment"] as const;

export default async function AdminLogsPage() {
  await requireRole("ADMIN");
  const users = await prisma.user.findMany({
    orderBy: { employeeId: "asc" },
    select: { id: true, name: true, employeeId: true, role: true },
  });
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">审计日志</h2>
      <p className="mt-1 text-sm text-gray-500">每一次网点、用户、预约、不可预约日的增删改都会记录在这里。可按操作人、操作类型、实体筛选。</p>
      <LogsTable
        users={users}
        actions={AUDIT_ACTIONS as unknown as string[]}
        entities={ENTITIES as unknown as string[]}
      />
    </div>
  );
}
