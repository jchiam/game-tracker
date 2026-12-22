# Tasks

## 1. Database function (`jonzone-supabase`)

- [x] 1.1 Confirm `assert_game_table` accepts every root and child table the 16 queries name, and that each child has exactly one foreign key to its parent; record the table list in the migration header. Verify by listing the tables from the service configs against the latest `assert_game_table` regex and the schema.
- [x] 1.2 Write migration `YYYYMMDD000000_game_load_game_rows.sql` adding `load_game_rows(p_queries jsonb)` per design D1, with a header checklist like the other RPC migrations. Verify `scripts/check-migrations.sh` passes.
- [x] 1.3 Exercise the function in a throwaway `postgres:16` container with the full migration history: two users' rows, a two-level query, a parties query ordered by `created_at`, a refused table name, a three-level query refused, and a child with no foreign key refused. Verify each checklist item and record the results in the migration PR.
- [x] 1.4 Open the migration PR in `jonzone-supabase` and verify its CI passes. The user merges and applies it.
- [x] 1.5 Measure on production per design D7 (three cold and three warm calls, plus the total response size) and record the numbers and the go or no-go result in `design.md`. On no-go, stop and revise the change.

## 2. Combined load in the service layer

- [x] 2.1 Add the select-string parser (design D2) and verify with unit tests that cover every game's roster and party select, including two-level nesting and multi-line selects.
- [x] 2.2 Add the Load Cache store function used by combined loads, with the existing guards (newer entry wins, settled user only, sign-out epoch). Verify with `loadCache.test.ts` cases for each guard.
- [x] 2.3 Return the combined-load handle (description, `key`, `map`) from `createRosterPersistence` and `createPartyPersistence`, and re-export it from each game's services. Verify in `rosterPersistence.test.ts` that `map` and `store` followed by the cached read give the same result as `load` for the same rows.
- [x] 2.4 Add `src/services/dashboardLoad.ts` (design D3, D4, D6): one RPC, per-table store, mapped result per game, shared in-flight request, prefetch skip when every entry is recent, one retry without a server response. Verify with unit tests for each behaviour, including a table missing from the response, a server error not retried, and two timeouts.
- [x] 2.5 Update `CLAUDE.md` (service layer, RPC list) and the Load Cache entry in `CONTEXT.md`. Verify `npm run format:check` passes.

## 3. Dashboard

- [x] 3.1 Add `roster` and `parties` handles to `BriefSource` and the 8 `src/pages/<game>/briefSource.ts` files; remove `loadRoster` and `loadParties` if unused. Verify `npx tsc -b` passes and each game's source test asserts its handles.
- [x] 3.2 Rework `useGrindDashboard` per design D5 (one load, whole-dashboard failure and retry, single generation guard). Verify `useGrindDashboard.test.ts` covers: one request for all games, cached paint then fresh, failure with mixed cached and uncached games, retry, and a stale response dropped after the user changes.
- [x] 3.3 Update `DashboardPage.tsx` for the whole-dashboard Retry and verify `DashboardPage.test.tsx` covers the error line and freshness-line Retry both reloading everything.
- [x] 3.4 Update the Grind Dashboard entry in `CONTEXT.md`. Verify `npm run format:check` passes.

## 4. Prefetch and warm-up

- [x] 4.1 Route `prefetchAll` (and so the `/dashboard` boot warm-up, the Dashboard link and the Selection-page idle prefetch) through `dashboardLoad`; `prefetchGame` keeps the per-game path. Verify `prefetch.test.ts` covers: one request for all games, nothing sent when every entry is recent, nothing signed out, and a failure staying silent.
- [x] 4.2 Verify with a unit test that a dashboard load started during the warm-up shares its request.

## 5. Integration

- [x] 5.1 Update `tests/dashboard.spec.ts` so its Supabase stubs answer `load_game_rows`, and add cases for: exactly one data request on open, the boot warm-up and the dashboard sharing it, and a timeout followed by a successful retry. Verify `npx playwright test --project=chromium tests/dashboard.spec.ts` passes.
- [x] 5.2 Run the full gate and verify it passes: `npx openspec validate --all`, `npm run format:check`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`.

## Workflow follow-up

- After the app deploy, re-measure the dashboard on production (40 s idle, reload, two runs) and compare time-to-fresh with the 2026-12-22 figures (4.5 s and 6.9 s).
- Archive the change once the PR is merged.
