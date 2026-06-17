// Audit log API. GET = ADMIN only.
// Query params: actorId, action, entity, page (1-based), pageSize (default 20, max 100).

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/require-role";
import type { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  const auth = await requireRoleApi("ADMIN");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const actorId = searchParams.get("actorId") || undefined;
  const action = searchParams.get("action") || undefined;
  const entity = searchParams.get("entity") || undefined;
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "20")));

  const where: Prisma.AuditLogWhereInput = {};
  if (actorId) where.actorId = actorId;
  if (action) where.action = action;
  if (entity) where.entity = entity;

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const actorIds = Array.from(new Set(items.map((i) => i.actorId)));
  const actors = actorIds.length > 0
    ? await prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true, employeeId: true } })
    : [];
  const actorById = new Map(actors.map((a) => [a.id, a]));

  return NextResponse.json({
    items: items.map((i) => ({
      id: i.id,
      action: i.action,
      entity: i.entity,
      entityId: i.entityId,
      payload: i.payload,
      createdAt: i.createdAt,
      actor: actorById.get(i.actorId) ?? null,
    })),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
