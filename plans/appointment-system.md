# 网点预约系统 — Construction Plan

## Context Brief (read first, every step)

**Objective**: Build a multi-branch appointment system where:
- Users log in with **employee ID (工号) + password**.
- The top of the main page has **branch tabs**; the bottom is a **month-view calendar** showing availability across the selected branch.
- **Weekends and all Chinese statutory holidays** are grayed out and unbookable.
- Each bookable day allows **at most one AM slot and one PM slot**.
- Bookings are made for the **next 30 days** from today only.
- Two non-admin roles:
  - **客户经理 (Account Manager)** — can create / read / update / delete **only their own** appointments. Each appointment captures `businessType` and `companyName`.
  - **柜台 (Counter)** — can view all appointments across all branches, and can mark specific dates as **blocked (with reason)** so no one can book them.
- **Admin** — full edit rights on every appointment, plus user management, branch management, and audit log viewer.

**Stack** (locked, do not change without amending this plan):
- **Next.js 14** (App Router) + **TypeScript** + **React 18**
- **Prisma** ORM + **SQLite** (file: `prisma/dev.db`)
- **NextAuth.js v4** (credentials provider) for session
- **shadcn/ui** + **Tailwind CSS** for components & calendar
- **zod** for input validation
- **bcryptjs** for password hashing
- **date-fns** for date math; **chinese-holidays** npm package for statutory holiday lookups
- Tests: **Vitest** (unit) + **Playwright** (E2E smoke)

**Project root**: `/root/dw/` (currently empty, not a git repo — **direct mode**, no branches/PRs).

**Working directory rule for every step**: `cd /root/dw` before any command.

**Conventions**:
- All file paths in this plan are relative to `/root/dw/`.
- Every step records created/modified files in a `STEP-N-FILES.md` log so a follow-up agent can roll back.
- No step may delete or rename a file created by a prior step without explicit instruction.

**Roles enum** (`prisma/schema.prisma`):
```prisma
enum Role { ADMIN COUNTER ACCOUNT_MANAGER }
```

**Day status enum** (server util in `src/lib/calendar.ts`):
```ts
type DayStatus =
  | "available"
  | "weekend"
  | "holiday"
  | "blocked"
  | "booked-am"      // AM slot taken, PM still available
  | "booked-pm"      // PM slot taken, AM still available
  | "booked-both"    // day full
  | "past";          // < today
```

**Booking window rule**: `dayInWindow = day >= today && day <= addDays(today, 30)`. Anything else is rejected.

**Timezone rule (CRITICAL — read before implementing calendar.ts)**:
- Database stores all `date` columns as **UTC midnight of the local calendar day** (e.g. `2026-07-15T00:00:00.000Z` represents the local day 2026-07-15).
- The application runs in the **server's local timezone** (configured via `process.env.TZ` or default). All date math (`isWeekend`, `isWithinBookingWindow`, `getDayStatus`, comparing `today`) must convert to local-day before doing weekday arithmetic.
- Helper: `toLocalDay(date: Date): Date` — strips the time component in local TZ. **Never** call `date.getDay()` directly on a UTC-truncated date in a non-UTC server.

**Slot constants** (`src/lib/calendar.ts`):
```ts
export const SLOTS = ["AM", "PM"] as const;
export type Slot = typeof SLOTS[number];
export const SLOT_LABEL: Record<Slot, string> = { AM: "上午 09:00–12:00", PM: "下午 13:30–17:00" };
```

---

## Step 1 — Foundation: bootstrap, Prisma schema, holiday seed

**Model tier**: strongest (data model is the source of truth for the entire app).

**Context from prior steps**: none — this is step 1.

**Files to create**:
- `package.json` — Next 14, Prisma, NextAuth, zod, bcryptjs, date-fns, chinese-holidays, shadcn deps, dev: vitest, playwright, prisma, typescript.
- `tsconfig.json`, `next.config.mjs`, `tailwind.config.ts`, `postcss.config.mjs`, `components.json` (shadcn).
- `prisma/schema.prisma` — models: `User`, `Branch`, `Appointment`, `Holiday`, `BlockedDate`, `AuditLog`.
- `prisma/seed.ts` — seed Chinese statutory holidays for 2025 + 2026 + 2027 using `chinese-holidays`; seed 1 default admin user (`admin` / `admin123`); seed 3 default branches (网点A, 网点B, 网点C).
- `src/app/layout.tsx`, `src/app/page.tsx` (placeholder "loading…").
- `src/lib/db.ts` — Prisma client singleton.
- `.env` — `DATABASE_URL="file:./dev.db"`, `NEXTAUTH_SECRET=dev-secret-change-me`, `NEXTAUTH_URL=http://localhost:3000`.
- `.gitignore` — node_modules, .next, prisma/dev.db, .env.

**Prisma schema spec** (must match exactly):
```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "sqlite"; url = env("DATABASE_URL") }

enum Role { ADMIN COUNTER ACCOUNT_MANAGER }

model User {
  id           String   @id @default(cuid())
  employeeId   String   @unique           // 工号
  passwordHash String
  name         String
  role         Role
  branchId     String?                    // null for ADMIN
  branch       Branch?  @relation(fields: [branchId], references: [id])
  appointments Appointment[]
  createdAt    DateTime @default(now())
}

model Branch {
  id        String   @id @default(cuid())
  name      String   @unique
  address   String?
  users     User[]
  appointments Appointment[]
  blockedDates BlockedDate[]
  createdAt DateTime @default(now())
}

model Appointment {
  id          String   @id @default(cuid())
  branchId    String
  branch      Branch   @relation(fields: [branchId], references: [id])
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  date        DateTime                  // store as UTC midnight of the local day
  slot        String                    // "AM" | "PM"
  businessType String
  companyName  String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  @@unique([branchId, date, slot])       // DB-level guard against double-book
}

model Holiday {
  id   String   @id @default(cuid())
  date DateTime @unique                  // UTC midnight of the local holiday
  name String                            // 春节 / 国庆节 / etc.
}

model BlockedDate {
  id        String   @id @default(cuid())
  branchId  String
  branch    Branch   @relation(fields: [branchId], references: [id])
  date      DateTime
  reason    String
  createdBy String                       // userId of COUNTER who blocked it
  createdAt DateTime @default(now())
  @@unique([branchId, date])
}

model AuditLog {
  id        String   @id @default(cuid())
  actorId   String
  action    String                       // "CREATE_APPOINTMENT" | "DELETE_USER" | ...
  entity    String                       // "Appointment" | "User" | ...
  entityId  String
  payload   String                       // JSON snapshot
  createdAt DateTime @default(now())
}
```

**Tasks**:
1. `cd /root/dw`
2. `npx create-next-app@14 . --typescript --tailwind --app --eslint --no-src-dir=false --import-alias "@/*" --use-npm` (or scaffold manually if interactive — fall back to `npm init -y` and write files).
3. `npm i prisma @prisma/client next-auth bcryptjs zod date-fns chinese-holidays`
4. `npm i -D vitest @types/bcryptjs`
5. `npx prisma init --datasource-provider sqlite`
6. Replace generated `prisma/schema.prisma` with the spec above.
7. Write `prisma/seed.ts` (holiday loop + default admin + 3 branches).
8. Add `"prisma": { "seed": "ts-node prisma/seed.ts" }` to `package.json`.
9. `npx prisma migrate dev --name init`
10. `npx prisma db seed`
11. `npm run dev` — confirm placeholder page loads at `http://localhost:3000`.

**Verification commands**:
```bash
npx prisma validate                       # schema parses
npx prisma migrate status                 # "Database schema is up to date"
sqlite3 prisma/dev.db "SELECT name FROM Holiday LIMIT 5;"   # expect Chinese holiday names
sqlite3 prisma/dev.db "SELECT employeeId, role FROM User;"  # expect admin / admin123 ADMIN
sqlite3 prisma/dev.db "SELECT name FROM Branch;"            # expect 3 branches
npm run build                             # compiles without TS errors
```

**Exit criteria**:
- `npx prisma studio` opens and shows 6 tables with seed data.
- `npm run dev` serves the placeholder page.
- `STEP-1-FILES.md` is written listing every file this step created.

**Rollback**: delete everything in `/root/dw/` except `plans/`. The schema is the source of truth — to evolve, prefer additive migrations (`prisma migrate dev --name <change>`), never edit applied migrations.

---

## Step 2 — Auth + role-based route protection

**Model tier**: strongest (auth bugs = total compromise).

**Context**: depends on Step 1 schema.

**Files to create/modify**:
- `src/app/api/auth/[...nextauth]/route.ts` — NextAuth handler with credentials provider.
- `src/lib/auth.ts` — `authOptions` exporting credentials provider, `session: { strategy: "jwt" }`, JWT callback that puts `role` and `branchId` into the token, session callback that exposes them.
- `src/middleware.ts` — protects everything under `/app/*`; redirects unauthenticated → `/login`; returns 403 page for role mismatch.
- `src/app/login/page.tsx` — form: 工号 + 密码, calls `signIn("credentials")`, on success redirects by role: ADMIN → `/admin`, COUNTER → `/counter`, ACCOUNT_MANAGER → `/app`.
- `src/app/admin/layout.tsx`, `src/app/admin/page.tsx` — placeholder admin home (only role check; content in step 3).
- `src/app/counter/layout.tsx`, `src/app/counter/page.tsx` — placeholder counter home.
- `src/app/app/layout.tsx`, `src/app/app/page.tsx` — placeholder account-manager home.
- `src/lib/roles.ts` — `requireRole(session, allowed: Role[])` helper for server components/actions.

**Tasks**:
1. Implement `authOptions` in `src/lib/auth.ts` using `prisma.user.findUnique({ where: { employeeId } })` + `bcrypt.compare`.
2. Add `role` and `branchId` to JWT and session.
3. Write `middleware.ts` with route protection. Pattern: matcher `["/admin/:path*", "/counter/:path*", "/app/:path*"]`.
4. Build `/login` page (Tailwind, shadcn `Input` + `Button`).
5. Implement `requireRole` and use it in each role-layout's server component to redirect on mismatch.
6. Add a logout button in each role layout (calls `signOut()`).
7. Smoke test: log in as admin seed user, see `/admin`; log in as a yet-to-exist test account — handle gracefully.

**Verification commands**:
```bash
npm run build                                                 # no TS errors
# Manual flow:
npm run dev &
# In another terminal:
curl -i http://localhost:3000/admin                           # expect 307 → /login
# Use Playwright (deferred to step 8) OR browser:
#   1. POST /api/auth/callback/credentials with admin/admin123
#   2. Confirm session cookie is set
#   3. GET /admin → 200
```

**Exit criteria**:
- Unauthenticated request to `/admin`, `/counter`, `/app` → 307 to `/login`.
- Logging in as ADMIN reaches `/admin`; COUNTER reaches `/counter`; ACCOUNT_MANAGER reaches `/app`.
- Wrong-role access (e.g. COUNTER visiting `/admin`) → redirected to their own home.
- `STEP-2-FILES.md` written.

**Rollback**: `rm src/middleware.ts src/lib/auth.ts src/app/api/auth/ src/app/login/ src/app/admin/ src/app/counter/ src/app/app/ src/lib/roles.ts`. The auth tables (`User.role`, `User.passwordHash`) remain from Step 1; only the auth wiring is removed.

---

## Step 3 — Admin: branch + user management

**Model tier**: default (straight CRUD over Step 1 schema, behind Step 2 auth).

**Context**: depends on Steps 1, 2. **Runs in parallel with Step 4** (no shared files — Step 3 owns `/admin/branches/*` and `/admin/users/*`; Step 4 owns `/counter/blocked-dates/*` and `src/lib/calendar.ts`).

**Files to create**:
- `src/app/api/branches/route.ts` — `GET` (any authenticated), `POST` (ADMIN only).
- `src/app/api/branches/[id]/route.ts` — `PUT`, `DELETE` (ADMIN only).
- `src/app/api/users/route.ts` — `GET` (ADMIN only), `POST` (ADMIN only).
- `src/app/api/users/[id]/route.ts` — `PUT`, `DELETE` (ADMIN only).
- `src/app/admin/branches/page.tsx` — table with add/edit/delete; shadcn `Table`, `Dialog`, `Input`.
- `src/app/admin/users/page.tsx` — table with add/edit/delete + role select + branch select.
- `src/app/admin/page.tsx` — replace placeholder with dashboard cards: total users, total branches, total appointments, recent audit entries.
- `src/lib/validation/branch.ts` — zod schema.
- `src/lib/validation/user.ts` — zod schema (employeeId regex `^\d{4,12}$`, password min 8).

**Tasks**:
1. Implement branch CRUD endpoints. Branches cannot be deleted if they have appointments — return 409 with a clear message.
2. Implement user CRUD. Passwords are hashed with `bcryptjs` on create and on update if a new password is provided. An ADMIN's `branchId` must be `null`; an ACCOUNT_MANAGER's `branchId` is required.
3. Build branch management page (shadcn Data Table pattern).
4. Build user management page (same pattern, with role + branch selects).
5. Wire audit-log writes: every create/update/delete in this step calls `prisma.auditLog.create(...)` with actorId from session, action, entity, entityId, JSON payload.
6. Add navigation: admin layout sidebar linking to branches, users, logs (logs page built in step 7).

**Verification commands**:
```bash
npm run build
# Authenticated as admin:
curl -s -b "session=..." http://localhost:3000/api/branches | jq length    # expect ≥3
curl -s -b "session=..." -X POST -H "Content-Type: application/json" \
  -d '{"name":"网点D","address":".../"}' \
  http://localhost:3000/api/branches                                      # expect 200 + id
sqlite3 prisma/dev.db "SELECT action, entity FROM AuditLog;"               # expect CREATE_BRANCH entry
# As COUNTER:
curl -s -b "session=..." -X POST http://localhost:3000/api/branches       # expect 403
```

**Exit criteria**:
- Admin can create / rename / delete branches and users.
- Non-admin API access → 403.
- Branch delete with appointments → 409 with informative message.
- `AuditLog` rows are created for every mutation.
- `STEP-3-FILES.md` written.

**Rollback**: `rm` all files listed in `STEP-3-FILES.md`. Existing data in `Branch` and `User` tables is preserved (delete only happens via the API, not the migration).

---

## Step 4 — Calendar logic + counter blocked-date management

**Model tier**: default.

**Context**: depends on Steps 1, 2. **Runs in parallel with Step 3**.

**Files to create**:
- `src/lib/calendar.ts` — pure utility:
  - `getChineseHoliday(date): string | null` — wraps `chinese-holidays`.
  - `isWeekend(date): boolean`.
  - `isWithinBookingWindow(date): boolean` — `day >= today && day <= addDays(today, 30)`.
  - `getDayStatus(date, branchId, appointments, blockedDates, holidays): DayStatus` — applies the priority order: `past` < `weekend` < `holiday` < `blocked` < `booked-both` < `booked-am|pm` < `available`.
- `src/lib/validation/blockedDate.ts` — zod.
- `src/app/api/blocked-dates/route.ts` — `GET` (any auth), `POST` (COUNTER or ADMIN).
- `src/app/api/blocked-dates/[id]/route.ts` — `DELETE` (COUNTER who created it, or ADMIN).
- `src/app/counter/blocked-dates/page.tsx` — month grid: pick a date, enter reason, submit; existing blocks listed below.
- `src/app/counter/page.tsx` — replace placeholder with link to blocked-dates + (after step 7) all-appointments.

**Tasks**:
1. Implement `src/lib/calendar.ts` with the spec above. Write a `vitest` unit test file `src/lib/calendar.test.ts` covering: weekend, holiday from seed, blocked date, both slots booked, AM only booked, past day, day outside 30-day window.
2. Implement blocked-date API endpoints. COUNTER can only create blocks for their own branch (enforce server-side); ADMIN can create for any branch.
3. Build `/counter/blocked-dates` page (read-only date picker that disables weekends/holidays/past dates using `isWeekend`, `getChineseHoliday`, and `isWithinBookingWindow`).
4. Add audit-log writes on create/delete of BlockedDate.

**Verification commands**:
```bash
npx vitest run src/lib/calendar.test.ts                                # expect all pass
npm run build
# As a COUNTER seeded in step 3 (create one for testing):
curl -s -b "session=..." http://localhost:3000/api/blocked-dates?branchId=<id> | jq
curl -s -b "session=..." -X POST -H "Content-Type: application/json" \
  -d '{"date":"2026-07-15T00:00:00Z","reason":"系统维护","branchId":"<id>"}' \
  http://localhost:3000/api/blocked-dates                              # expect 201
sqlite3 prisma/dev.db "SELECT date, reason FROM BlockedDate;"          # expect the new row
```

**Exit criteria**:
- All calendar unit tests pass.
- COUNTER can mark a future weekday as blocked with a reason.
- Marked dates are rejected by the booking endpoint (will be exercised in Step 6).
- `STEP-4-FILES.md` written.

**Rollback**: `rm` listed files; `BlockedDate` table data preserved.

---

## Step 5 — Calendar UI + branch tab switcher

**Model tier**: default.

**Context**: depends on Steps 2, 3, 4.

**Files to create/modify**:
- `src/app/app/page.tsx` (replaces placeholder) — main appointment page.
- `src/components/BranchTabs.tsx` — top horizontal tab bar; tabs = branches the user can see (ADMIN: all; COUNTER: their own; ACCOUNT_MANAGER: their own). Active branch held in URL search param `?branch=<id>` (default: first tab).
- `src/components/MonthCalendar.tsx` — month grid (7 columns), each cell shows day number + status icon/badge. Cells with status ≠ available (and ≠ booked-am/pm) are visually grayed and unclickable. **Click handler is a placeholder prop `onCellClick(date, slot)` — Step 6 wires it to `BookingDialog`.** Step 5 only renders a disabled "to be implemented" toast for now.
- `src/components/DayCell.tsx` — single cell rendering.
- `src/app/api/calendar/[branchId]/[yearMonth]/route.ts` — returns `{ days: [{ date, status }] }` for one month, computed server-side using `getDayStatus`.

**Tasks**:
1. Build `BranchTabs` (Tailwind, accessible `role="tablist"`).
2. Build `MonthCalendar` (use shadcn `Calendar` as a base or roll a custom grid — preference: custom grid for full control over cell rendering).
3. Build `/api/calendar/...` endpoint; uses `getDayStatus` for each day in the month, batches queries.
4. Wire `MonthCalendar` to fetch on mount + when branch tab or month changes; enforce that only current month and next month are reachable (server-side check too).
5. Add prev/next month buttons; disable them outside the [today, today+30] window.
6. Localize all UI strings in zh-CN.

**Verification commands**:
```bash
npm run build
# Manual:
#   1. Log in as ACCOUNT_MANAGER, expect to see branch tabs at top.
#   2. Switch tab → calendar refreshes.
#   3. Verify a Saturday/Sunday is grayed.
#   4. Verify a seeded holiday (e.g. 2026-10-01 国庆节) is grayed.
#   5. Verify a date in BlockedDate is grayed.
#   6. Verify a date > 30 days out is grayed / "out of range".
```

**Exit criteria**:
- Tabs switch the calendar's data source.
- Weekends, holidays, blocked, and out-of-window days are visually grayed and unclickable.
- Past days are also grayed.
- `STEP-5-FILES.md` written.

**Rollback**: `rm` listed files; revert `/app/page.tsx` to its Step 2 placeholder.

---

## Step 6 — Appointment booking (account manager)

**Model tier**: default.

**Context**: depends on Steps 4, 5.

**Files to create**:
- `src/app/api/appointments/route.ts` — `GET` (own; **COUNTER and ADMIN see all**, applied in step 7), `POST` (ACCOUNT_MANAGER only).
- `src/app/api/appointments/[id]/route.ts` — `PUT` re-runs the full validation from POST (date may change), `DELETE` (own only; ADMIN override in step 7).
- `src/components/BookingDialog.tsx` — modal triggered from `MonthCalendar` cell click. Fields: `businessType` (select from a fixed list: 账户开立 / 存款业务 / 贷款业务 / 理财业务 / 其他), `companyName` (text). AM/PM is the slot the user clicked. Submit → POST. On success → calendar refreshes.
- `src/app/app/my-appointments/page.tsx` — list of own appointments with edit/delete buttons.
- `src/lib/validation/appointment.ts` — zod.

**Tasks**:
1. Implement `POST /api/appointments` with full server-side validation:
   - `date` is in `[today, today+30]`.
   - `date` is a weekday, not a Chinese holiday, not a BlockedDate for that branch.
   - `slot ∈ SLOTS`.
   - DB-level unique constraint `@@unique([branchId, date, slot])` ensures no double-book — catch `P2002` and return 409.
   - Caller role is ACCOUNT_MANAGER (or ADMIN — bypass).
2. Implement `GET /api/appointments` returning **the caller's own** appointments (ACCOUNT_MANAGER + ADMIN-only override in step 7 extends this to "all" for COUNTER/ADMIN).
3. Implement `PUT /api/appointments/[id]` — **re-runs the same validation as POST** (date and slot may be edited; if changed, re-check window/holiday/blocked/unique). Restricted to owner; 403 otherwise. ADMIN override in step 7.
4. Implement `DELETE /api/appointments/[id]` — owner only; 403 otherwise. ADMIN override in step 7.
5. Build `BookingDialog` (shadcn `Dialog` + `Select` + `Input` + `Form`); wire to `MonthCalendar.onCellClick`.
6. Build `/app/my-appointments` list with edit/delete actions.
7. Audit-log writes on create/update/delete.

**Verification commands**:
```bash
npm run build
# As ACCOUNT_MANAGER, post a valid booking:
curl -s -b "session=..." -X POST -H "Content-Type: application/json" \
  -d '{"branchId":"<id>","date":"2026-07-08T00:00:00Z","slot":"AM","businessType":"贷款业务","companyName":"ACME"}' \
  http://localhost:3000/api/appointments                               # expect 201
# Try a second AM booking same day same branch:
# expect 409
# Try a weekend:
# expect 400
# Try outside 30-day window:
# expect 400
# Edit own appointment:
# expect 200
# Try to edit another user's appointment:
# expect 403
```

**Exit criteria**:
- Account manager can book AM or PM on a future, in-window, non-blocked, non-holiday, non-weekend day.
- A second booking for the same day+slot is rejected with 409.
- The same manager can edit and delete their own appointments only.
- `STEP-6-FILES.md` written.

**Rollback**: `rm` listed files; existing `Appointment` rows preserved.

---

## Step 7 — Counter view, admin edit-all, audit log viewer

**Model tier**: strongest (admin override + audit log are the security backstop).

**Context**: depends on Steps 2, 5, 6.

**Files to create**:
- Modify `src/app/api/appointments/route.ts` — **GET behavior**:
  - ACCOUNT_MANAGER → only their own appointments.
  - COUNTER → all appointments across all branches.
  - ADMIN → all appointments.
- Modify `src/app/api/appointments/[id]/route.ts` — ADMIN can PUT/DELETE any appointment.
- `src/app/counter/layout.tsx` — add a sidebar with links to "查看所有预约" and "设置不可预约日" (the latter already exists from step 4).
- `src/app/counter/appointments/page.tsx` — calendar view across all branches + filterable list of all appointments (read-only for COUNTER).
- `src/app/admin/appointments/page.tsx` — same view with edit/delete buttons enabled.
- `src/app/admin/logs/page.tsx` — audit log table with filters: actor, action, entity, date range. Paginated (20 per page).
- `src/app/api/logs/route.ts` — `GET` (ADMIN only) with filter query params.

**Tasks**:
1. Update the appointment API to allow ADMIN override on PUT/DELETE; log every override clearly in the audit entry (`payload.reason: "admin override"`).
2. Build counter "all appointments" view — read-only.
3. Build admin "all appointments" view — with edit/delete.
4. Build `/admin/logs` viewer with filters and pagination.
5. Sanity check: every prior step's mutations appear in the log.

**Verification commands**:
```bash
npm run build
# As COUNTER:
curl -s -b "session=..." http://localhost:3000/api/appointments | jq length  # expect own only? No — COUNTER can see all
# Counter cannot DELETE another's appointment:
curl -s -b "session=..." -X DELETE http://localhost:3000/api/appointments/<id> # expect 403
# Admin can:
curl -s -b "session=..." -X DELETE http://localhost:3000/api/appointments/<id> # expect 200
# Audit log:
sqlite3 prisma/dev.db "SELECT action, entity, payload FROM AuditLog ORDER BY createdAt DESC LIMIT 5;"
```

**Exit criteria**:
- COUNTER can read all appointments but cannot mutate others'.
- ADMIN can mutate any appointment; the override is recorded in the audit log.
- Admin log viewer displays all prior mutations with working filters.
- `STEP-7-FILES.md` written.

**Rollback**: `rm` listed files; revert the appointment API admin override; preserve all `AuditLog` rows.

---

## Step 8 — Polish, validation, i18n, smoke test, README

**Model tier**: default.

**Context**: depends on Step 7.

**Files to create/modify**:
- All UI strings → Chinese (final pass).
- Add `src/lib/errors.ts` — uniform error mapper for API routes (`{ code, message, details? }`).
- All API routes wrap their handlers in a `withErrorBoundary` helper that maps zod errors → 400, Prisma P2002 → 409, etc.
- `tests/e2e/booking.spec.ts` (Playwright) — happy path: log in as a seeded account manager, book an AM slot on a known future weekday, expect 201, reload calendar, expect AM marked booked.
- `tests/e2e/admin.spec.ts` — log in as admin, create a branch, create a user, see them in lists.
- `tests/e2e/counter-block.spec.ts` — log in as counter, mark a date as blocked, verify it's grayed in account-manager's calendar.
- `README.md` — setup steps, default credentials, role matrix, env vars, seed/reset commands, troubleshooting.

**Tasks**:
1. i18n pass: every user-facing string in Chinese.
2. Wire `withErrorBoundary` in every API route.
3. Add Playwright config and three spec files.
4. Run `npx playwright install --with-deps chromium` then `npx playwright test`.
5. Write README.

**Verification commands**:
```bash
npm run build
npx vitest run
npx playwright test
# Manual reset of dev DB to verify seed is reproducible:
rm prisma/dev.db && npx prisma migrate deploy && npx prisma db seed
```

**Exit criteria**:
- `npm run build` clean, zero TS errors.
- `npx vitest run` all green.
- `npx playwright test` all green.
- `rm prisma/dev.db && npx prisma migrate deploy && npx prisma db seed` reproduces a working DB.
- `STEP-8-FILES.md` written.

**Rollback**: this step only adds files; no destructive changes. To undo, `rm` the test files and the README.

---

## Parallel execution plan

| Wave | Steps that can run in parallel | Sync point |
|---|---|---|
| 1 | Step 1 | Step 2 |
| 2 | Step 2 | Step 3 + Step 4 |
| 3 | **Step 3** ↔ **Step 4** | Step 5 |
| 4 | Step 5 | Step 6 |
| 5 | Step 6 | Step 7 |
| 6 | Step 7 | Step 8 |
| 7 | Step 8 | done |

**Wall-clock optimal**: 7 waves (8 steps). With one agent per step in the parallel waves, the plan can be executed in ~7 sequential waves rather than 8 strict serial steps.

---

## Verification matrix (end-to-end, after step 8)

| Scenario | Expected | Verified by |
|---|---|---|
| Unauthenticated `/app` | redirect to `/login` | Playwright |
| Login with wrong password | form error | Playwright |
| Book AM on weekday in 30 days | 201, calendar shows AM booked | Playwright |
| Book AM same day same branch twice | 409 | unit + manual |
| Book on Saturday | 400 "周末不可预约" | unit + manual |
| Book on 国庆节 | 400 "节假日不可预约" | unit + manual |
| Book on COUNTER-blocked date | 400 | unit + manual |
| Book > 30 days out | 400 | unit + manual |
| ACCOUNT_MANAGER edits another user's appt | 403 | Playwright |
| COUNTER views all appts | 200, read-only | Playwright |
| ADMIN edits any appt | 200, audit log entry | Playwright |
| Audit log filter by actor | correct subset | manual |

---

## Anti-patterns to avoid (auditor checklist)

- ❌ Do NOT put role checks in client components only. Every API route must call `requireRole` server-side.
- ❌ Do NOT trust `branchId` from the request body for non-admin users — always override from session.
- ❌ Do NOT skip the DB unique constraint on `Appointment(branchId, date, slot)` — it is the last line of defense against double-booking under race conditions.
- ❌ Do NOT compute day status in the client from raw data — call the server `getDayStatus` so the rule set stays single-sourced.
- ❌ Do NOT use `Math.random` or `Date.now` inside seed data for holiday keys — use the actual holiday date.
- ❌ Do NOT commit `.env` or `prisma/dev.db`.
- ❌ Do NOT use raw `"AM"/"PM"` string literals — import `SLOTS` and `Slot` from `src/lib/calendar.ts`.
- ❌ Do NOT call `date.getDay()` on UTC-truncated dates — use the `toLocalDay` helper so weekday checks match the user's local calendar.
- ❌ Do NOT forget to re-validate window/holiday/blocked/unique on `PUT` when `date` or `slot` is changed.

---

## Open questions for the user (resolve before Step 1)

1. **Business types list** — defaults to `账户开立 / 存款业务 / 贷款业务 / 理财业务 / 其他`. Confirm or extend.
2. **Holiday source** — `chinese-holidays` npm package covers China public holidays. Confirm China-only (no Hong Kong / Macau / Taiwan variants).
3. **Default admin credentials** — proposal: `admin` / `admin123`. Change?
4. **Branches** — seed 3 placeholder branches (网点A/B/C) for first-run; admin can rename.
5. **Locale** — `zh-CN` only, or also `en-US` toggle?
6. **Deployment target** — local LAN only (SQLite fine), or public server (switch to Postgres + add auth hardening)?

Defaults will be used if not answered by Step 1 kickoff.
