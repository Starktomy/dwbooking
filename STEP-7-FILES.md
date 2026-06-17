# Step 7 — Files Created / Modified

Step 7: **Counter view + admin edit-all + audit log viewer**.

## Modified (API)
- `src/app/api/appointments/route.ts` — `GET` extended with role matrix: ACCOUNT_MANAGER → own; COUNTER/ADMIN → all (`?branchId=` filter).
- `src/app/api/appointments/[id]/route.ts` — `PUT`/`DELETE` allow `ADMIN` to edit any. Audit payload includes `"override": "admin override"`.

## Created (UI)
- `src/app/counter/appointments/page.tsx` + `AppointmentsTable.tsx` — filterable by branch; COUNTER read-only, ADMIN has delete.
- `src/app/admin/appointments/page.tsx` — reuses same table with `role="ADMIN"`.
- `src/app/admin/logs/page.tsx` + `LogsTable.tsx` — actor/action/entity filters, 20/page, pretty JSON.

## Created (API)
- `src/app/api/logs/route.ts` — `GET` (ADMIN), query params: `actorId`, `action`, `entity`, `page`, `pageSize` (max 100).

## Modified (Layouts)
- `src/app/admin/layout.tsx`, `src/app/counter/layout.tsx`, `src/app/counter/page.tsx` — real `Link` nav.

## Role matrix (final)
- ADMIN: view all / create own / edit any (audit override) / delete any / blocked-dates any branch / audit log.
- COUNTER: view all / blocked-dates own branch only.
- ACCOUNT_MANAGER: view/create/edit/delete own only.

## Audit payload example (admin override)
```json
{"date": "2026-06-26", "slot": "PM", "override": "admin override"}
```

## Verification (2026-06-17)
- ✅ `npx tsc --noEmit` — zero errors
- ✅ Integration: role-based GET filter + admin override delete
- ❌ `next build` / `next dev` — sandbox SIGBUS

## Deviations
- Admin appointment view is read + delete (no inline edit UI); API supports it.
- `useEffect` reloads on `page` change, not on filter change (apply button does both).

## Next
Step 8 — Polish, zod error mapping, README, smoke test.
