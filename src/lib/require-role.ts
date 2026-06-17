// Server-side role guard. Use in server components and API routes.
// Throws a redirect (for RSC) or returns a 401/403 response (for API routes).

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import type { Role } from "@/lib/roles";

export type SessionUser = {
  id: string;
  employeeId: string;
  name: string;
  role: Role;
  branchId: string | null;
};

/** Get the current session user, or null if not signed in. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

/** RSC guard: redirect to /login if no session, or to "/" if role mismatches. */
export async function requireRole(allowed: Role | Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const list = Array.isArray(allowed) ? allowed : [allowed];
  if (!list.includes(user.role)) redirect("/");
  return user;
}

/** API route guard: returns NextResponse on failure, or the user on success. */
export async function requireRoleApi(
  allowed: Role | Role[]
): Promise<{ ok: true; user: SessionUser } | { ok: false; response: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, response: NextResponse.json({ code: "UNAUTHENTICATED" }, { status: 401 }) };
  }
  const list = Array.isArray(allowed) ? allowed : [allowed];
  if (!list.includes(user.role)) {
    return { ok: false, response: NextResponse.json({ code: "FORBIDDEN" }, { status: 403 }) };
  }
  return { ok: true, user };
}
