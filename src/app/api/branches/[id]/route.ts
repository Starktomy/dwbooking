// Branches [id] API. PUT/DELETE = ADMIN only.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { branchUpdate } from "@/lib/validation";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = branchUpdate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const branch = await prisma.branch.update({ where: { id: params.id }, data: parsed.data });
    await writeAudit({ actor: auth.user, action: "UPDATE_BRANCH", entity: "Branch", entityId: branch.id, payload: branch });
    return NextResponse.json(branch);
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "DUPLICATE" }, { status: 409 });
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const apptCount = await prisma.appointment.count({ where: { branchId: params.id } });
  if (apptCount > 0) {
    return NextResponse.json(
      { code: "BRANCH_HAS_APPOINTMENTS", message: `该网点有 ${apptCount} 条预约,无法删除` },
      { status: 409 }
    );
  }
  const userCount = await prisma.user.count({ where: { branchId: params.id } });
  if (userCount > 0) {
    return NextResponse.json(
      { code: "BRANCH_HAS_USERS", message: `该网点有 ${userCount} 名用户,无法删除` },
      { status: 409 }
    );
  }
  await prisma.branch.delete({ where: { id: params.id } });
  await writeAudit({ actor: auth.user, action: "DELETE_BRANCH", entity: "Branch", entityId: params.id, payload: {} });
  return NextResponse.json({ ok: true });
}
