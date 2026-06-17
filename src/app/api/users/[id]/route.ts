// Users [id] API. PUT/DELETE = ADMIN only.

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { userUpdate } from "@/lib/validation";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = userUpdate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  const { password, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);

  // Cross-field checks: ADMIN must have null branch; others must have a branch.
  const existing = await prisma.user.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  const effectiveRole = (data.role as string | undefined) ?? existing.role;
  const effectiveBranch = "branchId" in data ? data.branchId : existing.branchId;
  if (effectiveRole === "ADMIN" && effectiveBranch !== null) {
    return NextResponse.json({ code: "BRANCH_REQUIRED_NULL" }, { status: 400 });
  }
  if (effectiveRole !== "ADMIN" && !effectiveBranch) {
    return NextResponse.json({ code: "BRANCH_REQUIRED" }, { status: 400 });
  }

  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data,
      select: { id: true, employeeId: true, name: true, role: true, branchId: true },
    });
    await writeAudit({ actor: auth.user, action: "UPDATE_USER", entity: "User", entityId: user.id, payload: user });
    return NextResponse.json(user);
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
  const apptCount = await prisma.appointment.count({ where: { userId: params.id } });
  if (apptCount > 0) {
    return NextResponse.json(
      { code: "USER_HAS_APPOINTMENTS", message: `该用户有 ${apptCount} 条预约,无法删除` },
      { status: 409 }
    );
  }
  await prisma.user.delete({ where: { id: params.id } });
  await writeAudit({ actor: auth.user, action: "DELETE_USER", entity: "User", entityId: params.id, payload: {} });
  return NextResponse.json({ ok: true });
}
