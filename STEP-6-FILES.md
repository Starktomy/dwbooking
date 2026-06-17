# Step 6 — Files Created / Modified

Step 6: **Appointment booking (account manager)**.

## Created (API)
- `src/app/api/appointments/route.ts` — GET (own), POST (validates: window, weekend, holiday, blocked, double-book via `@@unique`).
- `src/app/api/appointments/[id]/route.ts` — PUT (re-validates if date/slot changes), DELETE (owner only).

## Created (UI)
- `src/components/BookingDialog.tsx` — modal: slot picker (auto-defaults to first free slot), business-type select, company-name input.
- `src/app/app/my-appointments/page.tsx` + `MyAppointmentsTable.tsx` — list with inline `businessType` change, `companyName` blur-save, delete.

## Modified
- `src/app/app/CalendarPage.tsx` — replaced `alert` placeholder with `BookingDialog`; `reloadKey` triggers calendar refresh.
- `src/app/app/layout.tsx` — real `Link` nav.

## Validation pipeline
1. zod schema (date format, slot, businessType, companyName)
2. `isWithinBookingWindow` (today..today+30)
3. `isWeekend`
4. `isHolidayOrWeekend` (Chinese holidays)
5. `BlockedDate` lookup via `branchId_date` composite key
6. DB `@@unique([branchId, date, slot])` → 409 SLOT_TAKEN

## Business types
`账户开立` / `存款业务` / `贷款业务` / `理财业务` / `其他`

## Verification (2026-06-17)
- ✅ `npx tsc --noEmit` — zero errors
- ✅ Integration: create AM appointment, P2002 on duplicate AM, PM coexists on same day
- ❌ `next build` / `next dev` — sandbox SIGBUS (unchanged)

## Deviations
- BookingDialog is create-only; edit happens in `my-appointments`.
- my-appointments edit is `businessType` + `companyName` only (no date/slot UI); API supports it but Step 6 doesn't expose the UI.

## Next
Step 7 — Counter view + admin edit-all + audit log viewer.
