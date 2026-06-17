# Steps 3 & 4 — Files Created / Modified

Steps 3 (admin branch+user CRUD) and 4 (calendar logic + blocked dates) of `/root/dw/plans/appointment-system.md`, executed together since the plan calls them parallel.

## Created (lib helpers)

| Path | Purpose |
|---|---|
| `src/lib/require-role.ts` | `getSessionUser`, `requireRole` (RSC), `requireRoleApi` (API). |
| `src/lib/audit.ts` | `writeAudit()` — single entry-point for `prisma.auditLog.create` from all mutations. |
| `src/lib/calendar.ts` | Pure date/slot/status utilities. `SLOTS`, `SLOT_LABEL`, `fromLocalYMD`, `ymd`, `parseYMD`, `isWeekend`, `isWithinBookingWindow`, `isHolidayOrWeekend` (async), `getDayStatus`. |
| `src/lib/validation/index.ts` | zod schemas: `branchCreate/Update`, `userCreate/Update`, `blockedDateCreate`, `appointmentCreate/Update`. |
| `src/types/chinese-holidays.d.ts` | Ambient declaration for the un-typed `chinese-holidays` package. |
| `vitest.config.ts` | Vitest config. |
| `src/lib/calendar.test.ts` | 6 unit tests for calendar utilities — all pass. |

## Created (API routes — Step 3)

| Path | Methods | Auth |
|---|---|---|
| `src/app/api/branches/route.ts` | `GET` (any), `POST` (ADMIN) | |
| `src/app/api/branches/[id]/route.ts` | `PUT`, `DELETE` (ADMIN) | refuses delete if branch has appointments or users (409) |
| `src/app/api/users/route.ts` | `GET`, `POST` (ADMIN) | bcrypt-hashes password; validates ADMIN-null-branch / others-must-have-branch |
| `src/app/api/users/[id]/route.ts` | `PUT`, `DELETE` (ADMIN) | refuses delete if user has appointments (409) |

## Created (API routes — Step 4)

| Path | Methods | Auth |
|---|---|---|
| `src/app/api/blocked-dates/route.ts` | `GET` (any; defaults to caller's branch), `POST` (COUNTER/ADMIN) | rejects past/out-of-window/weekend; COUNTER cannot cross branches |
| `src/app/api/blocked-dates/[id]/route.ts` | `DELETE` (creator or ADMIN) | enforces branch ownership for COUNTER |

All mutations call `writeAudit()`. Conflict (P2002) → HTTP 409 with localized message.

## Created (UI pages)

| Path | Purpose |
|---|---|
| `src/app/admin/page.tsx` (replaced) | Dashboard with 4 stat cards + last 10 audit log entries. |
| `src/app/admin/branches/page.tsx` + `BranchesTable.tsx` | Add/rename/delete. |
| `src/app/admin/users/page.tsx` + `UsersTable.tsx` | Add/inline-role-change/delete. |
| `src/app/counter/page.tsx` (updated) | Nav link to blocked-dates. |
| `src/app/counter/blocked-dates/page.tsx` + `BlockedDatesTable.tsx` | COUNTER-scoped; date dropdown filters to next-30-days workdays. |

## Modified

- `package.json` — `date-fns` + `@types/date-fns` (re-installed to fix missing type files).

## Verification (2026-06-17)

- ✅ `npx tsc --noEmit` — zero errors
- ✅ `npx vitest run` — **6/6 PASS**
- ✅ Manual Prisma integration smoke test (create branch + blocked-date + cleanup) — PASS
- ❌ `next build` / `next dev` — sandbox SIGBUS (unchanged)

## Deviations

- `date-fns` re-installed (type files were missing in Step 1's `npm install`); `@types/date-fns` ended up in `dependencies` (npm heuristic) — non-blocking.
- Audit log writes are wired in this step (not just step 7) — the plan's Step 7 builds the viewer for them.
- `BlockedDatesTable` filters dates client-side; server API also rejects weekends (defense in depth).

## Next

Step 5 — Calendar UI + branch tabs.
