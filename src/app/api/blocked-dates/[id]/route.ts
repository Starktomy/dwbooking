// Blocked-dates [id] API. DELETE = creator (COUNTER) or ADMIN.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi(["ADMIN", "COUNTER"]);
  if (!auth.ok) return auth.response;
  const bd = await prisma.blockedDate.findUnique({ where: { id: params.id } });
  if (!bd) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  if (auth.user.role === "COUNTER" && (bd.createdBy !== auth.user.id || bd.branchId !== auth.user.branchId)) {
    return NextResponse.json({ code: "FORBIDDEN" }, { status: 403 });
  }
  await prisma.blockedDate.delete({ where: { id: params.id } });
  await writeAudit({
    actor: auth.user,
    action: "DELETE_BLOCKED_DATE",
    entity: "BlockedDate",
    entityId: params.id,
    payload: { branchId: bd.branchId, date: bd.date.toISOString().slice(0, 10) },
  });
  return NextResponse.json({ ok: true });
}
