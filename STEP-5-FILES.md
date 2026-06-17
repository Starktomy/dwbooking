# Step 5 — Files Created / Modified

Step 5 of `/root/dw/plans/appointment-system.md`: **Calendar UI + branch tab switcher**.

## Created

| Path | Purpose |
|---|---|
| `src/app/api/calendar/[branchId]/[yearMonth]/route.ts` | GET — returns month grid with each day's status. Combines `getDayStatus` + holiday lookup + blocked-date lookup. Read-only. |
| `src/components/BranchTabs.tsx` | Top tab bar; syncs `?branch=` URL param. |
| `src/components/DayCell.tsx` | Single day cell. Color-coded by status; AM/PM dots show slot availability. |
| `src/components/MonthCalendar.tsx` | Month grid (6 rows × 7 cols). Calls the calendar API. |
| `src/app/app/CalendarPage.tsx` | Client wrapper with prev/next month buttons + onCellClick handler (placeholder for Step 6). |

## Modified

- `src/app/app/page.tsx` (replaced placeholder) — server component. ACCOUNT_MANAGER → own branch only; ADMIN → all branches. Renders `BranchTabs` + `CalendarPage`. URL `?branch=<id>` drives the active tab.

## Verification (2026-06-17)

- ✅ `npx tsc --noEmit` — zero errors
- ✅ Direct DB check: 7 国庆节 rows for Oct 2026; Oct 10 = Sat (dow=6) — weekend logic will mark it correctly
- ❌ `next build` / `next dev` — sandbox SIGBUS (unchanged)

## Deviations

- Prev/next month is a binary toggle (current / next), not a free-form picker — matches the plan's "only current month and next month are reachable".
- Cell click handler is an `alert()` placeholder; real `BookingDialog` arrives in Step 6.
- No virtualization (fixed 6×7 grid).

## Next

Step 6 — Appointment booking (account manager).
