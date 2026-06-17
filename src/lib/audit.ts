// Audit log helper. All mutations in steps 3-7 call this to record who did what.
// Payload is a JSON string snapshot of relevant fields (never include passwordHash).

import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/require-role";

export type AuditAction =
  | "CREATE_BRANCH"
  | "UPDATE_BRANCH"
  | "DELETE_BRANCH"
  | "CREATE_USER"
  | "UPDATE_USER"
  | "DELETE_USER"
  | "CREATE_BLOCKED_DATE"
  | "DELETE_BLOCKED_DATE"
  | "CREATE_APPOINTMENT"
  | "UPDATE_APPOINTMENT"
  | "DELETE_APPOINTMENT";

export type AuditEntity = "Branch" | "User" | "BlockedDate" | "Appointment";

export async function writeAudit(args: {
  actor: SessionUser;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  payload?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: args.actor.id,
      action: args.action,
      entity: args.entity,
      entityId: args.entityId,
      payload: JSON.stringify(args.payload ?? {}),
    },
  });
}
