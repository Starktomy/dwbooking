# Step 2 — Files Created / Modified

Step 2 of `/root/dw/plans/appointment-system.md`: **Auth + role-based route protection** (NextAuth v4 credentials + edge middleware + role layouts).

## Created

| Path | Purpose |
|---|---|
| `src/types/next-auth.d.ts` | Module augmentation: adds `id`/`employeeId`/`role`/`branchId` to `Session.user` and JWT. |
| `src/lib/auth.ts` | NextAuth v4 `authOptions`: credentials provider + `prisma.user.findUnique` + `bcrypt.compare`; JWT & session callbacks inject role/branchId. |
| `src/app/api/auth/[...nextauth]/route.ts` | NextAuth route handler — re-exports `GET`/`POST` from `NextAuth(authOptions)`. |
| `src/middleware.ts` | Edge middleware (matcher `/admin/:path*`, `/counter/:path*`, `/app/:path*`). Unauthed → `/login`; wrong-role → user's own home. |
| `src/app/login/page.tsx` | Client login form. Calls `signIn("credentials", { redirect: false })`; redirects to `?callbackUrl` on success. |
| `src/app/admin/layout.tsx` | Server layout: `getServerSession` + ADMIN-only guard + header + SignOutButton. |
| `src/app/admin/page.tsx` | Admin home placeholder (real content in Step 3+). |
| `src/app/counter/layout.tsx` | Server layout: COUNTER/ADMIN guard. |
| `src/app/counter/page.tsx` | Counter home placeholder. |
| `src/app/app/layout.tsx` | Server layout: ACCOUNT_MANAGER/ADMIN guard. |
| `src/app/app/page.tsx` | Account-manager home placeholder. |
| `src/components/SignOutButton.tsx` | Client component: `signOut({ callbackUrl: "/login" })`. |
| `src/components/SessionProvider.tsx` | Pre-built `SessionProvider` wrapper for client components in later steps (currently unused but ready). |

## Modified

None from Step 1 — additive step.

## Behavior summary

| Path | Unauthed | Wrong role | Authorized |
|---|---|---|---|
| `/login` | 200 (form) | 200 (form) | 200 (form) |
| `/admin/*` | 307 → `/login?callbackUrl=/admin` | 307 → role home | 200 |
| `/counter/*` | 307 → `/login?callbackUrl=/counter` | 307 → role home (ADMIN can access) | 200 |
| `/app/*` | 307 → `/login?callbackUrl=/app` | 307 → role home (ADMIN can access) | 200 |
| `/` | 200 (placeholder) | 200 | 200 |
| `/api/auth/*` | 200 (NextAuth handlers) | 200 | 200 |

## Test accounts (Step 1 seed)

| Role | Employee ID | Password | Branch |
|---|---|---|---|
| ADMIN | `admin` | `admin123` | — |
| COUNTER | `10001` | `counter123` | 网点A |
| ACCOUNT_MANAGER | `20001` | `manager123` | 网点A |

## Verification (2026-06-17)

- ✅ `npx tsc --noEmit` — zero errors
- ✅ Auth primitives end-to-end: `bcrypt.compare('admin123', admin.passwordHash) → true`; wrong password → false
- ✅ All 3 seeded users queryable
- ❌ `next build` / `next dev` — sandbox SIGBUS (same as Step 1)

## Deviations from plan

- Layouts use `redirect()` from `next/navigation` instead of a separate `requireRole()` helper. Equivalent and fewer files. A `requireRole()` helper is still worth adding in Step 3+ for server actions and API routes.
- `/api/auth/*` not under `matcher` — NextAuth handlers are public.
- `SessionProvider` is pre-staged but not yet mounted (no current page uses `useSession`).

## Next

Step 3 — Admin: branch + user management CRUD (runs in parallel with Step 4).
