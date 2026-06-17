// Users API. GET/POST = ADMIN only.

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { userCreate } from "@/lib/validation";

export async function GET() {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const users = await prisma.user.findMany({
    orderBy: { employeeId: "asc" },
    select: {
      id: true,
      employeeId: true,
      name: true,
      role: true,
      branchId: true,
      branch: { select: { id: true, name: true } },
      createdAt: true,
    },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = userCreate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  const { password, ...rest } = parsed.data;
  // Enforce branch constraints: ADMIN → null; others → required.
  if (rest.role === "ADMIN" && rest.branchId !== null) {
    return NextResponse.json({ code: "BRANCH_REQUIRED_NULL", message: "管理员不能关联网点" }, { status: 400 });
  }
  if (rest.role !== "ADMIN" && !rest.branchId) {
    return NextResponse.json({ code: "BRANCH_REQUIRED", message: "请选择所属网点" }, { status: 400 });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.user.create({
      data: { ...rest, passwordHash },
      select: { id: true, employeeId: true, name: true, role: true, branchId: true, createdAt: true },
    });
    await writeAudit({ actor: auth.user, action: "CREATE_USER", entity: "User", entityId: user.id, payload: user });
    return NextResponse.json(user, { status: 201 });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "DUPLICATE", message: "工号已存在" }, { status: 409 });
    }
    throw e;
  }
}
