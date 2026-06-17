// Branches API. GET = any authed; POST = ADMIN only.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import { writeAudit } from "@/lib/audit";
import { branchCreate } from "@/lib/validation";

export async function GET() {
  const auth = await requireRoleApi(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]);
  if (!auth.ok) return auth.response;
  const branches = await prisma.branch.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(branches);
}

export async function POST(req: Request) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const parsed = branchCreate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const branch = await prisma.branch.create({ data: parsed.data });
    await writeAudit({ actor: auth.user, action: "CREATE_BRANCH", entity: "Branch", entityId: branch.id, payload: branch });
    return NextResponse.json(branch, { status: 201 });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ code: "DUPLICATE", message: "网点名称已存在" }, { status: 409 });
    }
    throw e;
  }
}
