# Proposal

## Why

After about 30 s without requests, the Grind Dashboard's 16 parallel queries take 2.3–6.9 s to return on production, so the cached briefs stay read-only for that long. Measured on 2026-12-22, each query alone is fast (26–57 ms warm, 295–1,216 ms cold) and the same 16 queries sent one after another finish in 1.3 s cold. The delay comes from sending them together: the likely cause is that the API server closes its idle database connections and a 16-wide burst has to open many new ones on the free-tier instance.

## What Changes

- Add a database function that returns the signed-in user's rows for a list of roster and party queries in one call, each with its nested child rows, under the caller's row-level security. It lives in the `jonzone-supabase` repo.
- The Grind Dashboard loads every game through one call to that function instead of two queries per game. The rows are stored in the existing per-query Load Cache entries, so game pages still paint from them.
- The boot warm-up for `/dashboard` and the Dashboard-link and Selection-page prefetches send the same single call, and an overlapping dashboard load joins it.
- **BREAKING** (behaviour): dashboard games no longer load and fail independently. One failed call fails every game that has no cached copy, and Retry reloads the whole dashboard.
- The dashboard load is retried once automatically when it fails without a server response (timeout or network error). The slowest measured run took 6.9 s of the 10 s request timeout.
- Game pages keep their two per-table queries. Server-side keep-warm and client concurrency tuning stay out of scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-grind-dashboard`: the dashboard loads all games with one request; failure and Retry apply to the whole dashboard; one automatic retry on a timeout or network error.
- `shared-load-cache`: a combined load stores one entry per query; whole-dashboard prefetches and the boot warm-up send one request and share it with an overlapping dashboard load.

## Impact

- **Database (`jonzone-supabase`)**: one new migration adding a `SECURITY INVOKER` function guarded by `assert_game_table`. It must be applied before the app change merges.
- **Services**: `src/services/rosterPersistence.ts` (both factories expose their query description and a way to store combined rows), a new combined-load service module.
- **Dashboard**: `src/lib/briefSource.ts`, the 8 `src/pages/<game>/briefSource.ts` files, `src/hooks/useGrindDashboard.ts`, `src/lib/prefetch.ts`, `src/pages/dashboard/DashboardPage.tsx`.
- **Tests**: unit tests for the files above, `tests/dashboard.spec.ts` (its Supabase stubs must answer the function call).
- **Docs**: `CONTEXT.md` (Load Cache, Grind Dashboard), `CLAUDE.md` (service layer, RPC list).
- **Risk**: an earlier single-request attempt (a PostgREST embed through `user_profiles`) was slower when warm (1.0 s). The function is measured on production before the app is wired to it; if it is not faster, the fallback is to send the existing queries one after another.
