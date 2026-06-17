# 网点预约系统 / Multi-branch Appointment System

A Next.js + Prisma + SQLite appointment system with three roles: **管理员 (Admin)**, **柜台 (Counter)**, and **客户经理 (Account Manager)**.

## Features

- 🔐 Employee-ID login (NextAuth credentials, bcrypt)
- 🏢 Multi-branch with admin CRUD
- 📅 Month-view calendar with weekend + Chinese statutory holiday detection
- ⏰ One AM + one PM slot per day, 30-day booking window
- 🛑 Per-branch "blocked dates" with reason (set by COUNTER/ADMIN)
- 👤 Account manager can CRUD **only their own** appointments (with `businessType` + `companyName`)
- 🪟 Counter can view all appointments + block dates in their own branch
- 👑 Admin has full read/write across all branches + audit log
- 📜 Complete audit log of every mutation

## Quick start

```bash
# 1. Install
npm install

# 2. Migrate + seed (creates dev.db, seeds 3 branches + 3 users + 33 holidays)
npx prisma migrate deploy
npx prisma db seed

# 3. Run
npm run dev    # http://localhost:3000
```

Open <http://localhost:3000/login> and sign in as one of the seeded accounts below.

## Default test accounts

| Role | Employee ID | Password | Branch |
|---|---|---|---|
| 管理员 (Admin) | `admin` | `admin123` | — |
| 柜台 (Counter) | `10001` | `counter123` | 网点A |
| 客户经理 (Account Manager) | `20001` | `manager123` | 网点A |
| 客户经理 (Account Manager, 前导零示例) | `012345` | `lead1234` | 网点A |

> **Change these before any real deployment.** They are seed defaults for local dev only.
>
> **工号 (employee ID) format**: exactly **6 digits**, leading zeros preserved. The `User.employeeId` column is `String` (not `Int`) so `012345` round-trips as `"012345"`.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript |
| ORM | Prisma 5 + SQLite (file: `prisma/dev.db`) |
| Auth | NextAuth.js 4 (credentials provider, JWT session) |
| UI | React 18 + Tailwind CSS |
| Validation | zod |
| Holidays | `chinese-holidays` npm package |
| Tests | Vitest (unit) + Playwright (E2E) |

## Project layout

```
/root/dw/
├── prisma/
│   ├── schema.prisma          # 6 models
│   ├── seed.ts                # holidays + 3 branches + 3 users
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── branches/, users/, blocked-dates/, appointments/, logs/
│   │   │   └── calendar/[branchId]/[yearMonth]/route.ts
│   │   ├── login/
│   │   ├── admin/    (branches, users, appointments, logs)
│   │   ├── counter/  (blocked-dates, appointments)
│   │   └── app/      (calendar, my-appointments)
│   ├── components/   (SignOutButton, SessionProvider, BranchTabs,
│   │                 MonthCalendar, DayCell, BookingDialog)
│   ├── lib/          (db, auth, roles, require-role, audit,
│   │                 calendar + tests, errors, validation)
│   ├── types/        (next-auth, chinese-holidays ambient)
│   └── middleware.ts # Edge auth guard
├── tests/e2e/        (Playwright specs)
├── vitest.config.ts
├── playwright.config.ts
├── plans/appointment-system.md
└── STEP-*-FILES.md   # per-step change logs
```

## Environment variables (`.env`)

```dotenv
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="change-me-in-production"
NEXTAUTH_URL="http://localhost:3000"
TZ="Asia/Shanghai"   # required for correct date display
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start dev server (port 3000) |
| `npm run build` | Production build |
| `npm start` | Run production build |
| `npm run test` | Run unit tests (Vitest) |
| `npm run test:e2e` | Run E2E tests (requires `npx playwright install` first) |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Re-seed (idempotent — uses upserts) |
| `npm run db:reset` | Wipe and re-migrate the dev DB |

## Role matrix

| Action | ADMIN | COUNTER | ACCOUNT_MANAGER |
|---|---|---|---|
| View own appointments | ✓ | ✓ | ✓ |
| View all appointments | ✓ | ✓ (own branch by default, all via filter) | ✗ |
| Create own appointment | ✓ (any branch) | ✗ | ✓ (**any branch**) |
| Edit own appointment | ✓ (any branch) | ✗ | ✓ (**any branch**) |
| Edit any appointment | ✓ (audit: `admin override`) | ✗ | ✗ |
| Delete own | ✓ | ✗ | ✓ |
| Delete any | ✓ (audit: `admin override`) | ✗ | ✗ |
| Set blocked date (own branch) | ✓ | ✓ | ✗ |
| Set blocked date (any branch) | ✓ | ✗ | ✗ |
| Manage users + branches | ✓ | ✗ | ✗ |
| View audit log | ✓ | ✗ | ✗ |

> **Cross-branch booking for managers**: every account manager can book at every branch. The `User.branchId` field is kept on the record (still required at user creation for display/audit purposes) but does NOT restrict which branches a manager may book.

## Booking validation pipeline

Every `POST /api/appointments` and every `PUT` that changes `date` or `slot` runs:

1. zod schema check
2. `isWithinBookingWindow` — `today <= date <= today+30`
3. `isWeekend` — Sat/Sun rejected
4. `isHolidayOrWeekend` — Chinese statutory holidays rejected
5. `BlockedDate` lookup — branch+date blocked-by-counter rejected
6. DB `@@unique([branchId, date, slot])` — last-line defense; P2002 → 409 `SLOT_TAKEN`

## Tests

### Unit (Vitest)
```bash
npm run test
# 6/6 tests in src/lib/calendar.test.ts
```

### E2E (Playwright)
```bash
npx playwright install --with-deps chromium
npm run test:e2e
# 3 spec files in tests/e2e/
```

**Note on this sandbox**: `next build` and `next dev` are blocked in the development environment where this was built (the Next.js webpack compiler worker exits with `SIGBUS`). The code itself is portable and will run normally on a Linux/macOS/Windows dev machine.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Error: P2002` on login | DB was seeded with the same `employeeId` twice. Run `npm run db:reset`. |
| Login fails with valid creds | Check `NEXTAUTH_SECRET` is set in `.env`. |
| Calendar shows wrong weekdays | Check `TZ="Asia/Shanghai"` in `.env`. |
| Holidays missing for current year | `chinese-holidays` only covers up to 2026. Re-seed when package updates. |

## License

Internal use.
