# Tasks

## 1. Cache core

- [x] 1.1 Add `src/lib/loadCache.ts` (design D2, D3, D9):
  - the key builder `gt-cache:v1:<userId>:<table>:<hash(select)>`;
  - `read`, which treats a parse failure or a missing field as absent;
  - `write`, which swallows quota errors and prunes the same user and table stored under other hashes;
  - `fetch`, with in-flight sharing;
  - `prefetch`, with the 30 s window;
  - `clearAll`.

  Verify with `src/lib/loadCache.test.ts`, which covers:
  - a round trip;
  - a hash miss when the select string changes;
  - a corrupt entry;
  - the quota error;
  - pruning;
  - a shared in-flight promise;
  - the prefetch window skip;
  - `clearAll` removing only `gt-cache:` keys.

- [x] 1.2 Add `src/lib/persistedSession.ts` with `peekPersistedUserId()` (D6). Verify with a test that pins the `sb-<ref>-auth-token` key derived from `VITE_SUPABASE_URL`, and covers its `null` paths: no entry, bad JSON, no user.
- [x] 1.3 Add `src/components/FreshnessBar.tsx` and its `.css` (spec "Freshness indicator"):
  - a polite live region (`aria-live`);
  - the narrow relative age;
  - a 30 s tick;
  - "Couldn't refresh" with a Retry control;
  - hidden when the data is fresh;
  - tokens only, no raw colours.

  Verify with `FreshnessBar.test.tsx`, using fake timers for the age tick, plus `FreshnessBar.stories.tsx` with the states cached, cached-error and fresh.

## 2. Persistence factories

- [x] 2.1 Update `createRosterPersistence` in `src/services/rosterPersistence.ts` (D1, D7):
  - `load` goes through `loadCache.fetch` and writes the raw rows;
  - add `readCached(userId)`, which uses the same mapping as `load`;
  - add `refreshCache(userId)`;
  - add `prefetch(userId)`.

  Verify by extending `rosterPersistence.test.ts`:
  - a cached read maps against the current catalog;
  - a write happens only on success;
  - DB-disabled returns empty and does not touch the cache.

- [x] 2.2 Make the same additions to `createPartyPersistence`: `loadParties` caches, plus `readCachedParties`, `refreshCache` and `prefetch`. Re-export the new functions from every per-game `{entity}Service.ts` and `partyService.ts`, keeping the adapter pattern. Verify with `rosterPersistence.test.ts` party cases; `tsc -b` must pass.
- [x] 2.3 Extend `BriefSource` in `src/lib/briefSource.ts`:
  - `readCachedRoster` and `readCachedParties`;
  - `prefetch`.

  Wire them in the 8 `src/pages/<game>/briefSource.ts` files. Verify with `briefSource.test.ts`, which asserts every brief game exposes them.

## 3. Shared hooks

- [x] 3.1 Update `useRoster` (D4, D7, specs `shared-roster`):
  - the initial state comes from `readCached(peekPersistedUserId())`;
  - the load starts from the persisted user id, without waiting for `isAuthLoading`, and discards a mismatch with the settled session;
  - add the `freshness` state;
  - guard the mutators unless fresh;
  - add `cached-error` handling and retry from it;
  - call `refreshCache` after pending saves drain and after insert, remove and restore settle.

  Add `refreshCache`, `readCached` and `peek` to `RosterConfig`. Verify by extending `useRoster.test.ts` with these scenarios:
  - cached copy on mount;
  - DB load fails with a cached copy shown;
  - interaction during refresh sends no write;
  - the cache is refreshed after saves drain;
  - a session mismatch is discarded.

- [x] 3.2 Update `useParties` in the same way: cached initial state, `freshness`, guarded `saveParty` and `deleteParty`, and retry from `cached-error`. Guard favorite toggling in the per-game party hooks using `freshness`. Verify by extending `useParties.test.ts` and the per-game party hook tests that toggle favorites. The new scenarios are "Cached copy available", "DB load fails with a cached copy shown" and "Delete during refresh".
- [x] 3.3 Update `useAuth` to call `loadCache.clearAll()` on `SIGNED_OUT` (D9). Verify with `useAuth.test.ts`, which covers:
  - `SIGNED_OUT` clears;
  - other events do not clear.

## 4. Game pages

- [x] 4.1 Update `RosterPageLayout` (D5, spec "Game page freshness line"):
  - add the `freshness` prop;
  - add `combineFreshness`;
  - render `FreshnessBar` in the header;
  - mark the content regions `inert` while not fresh;
  - a `cached-error` status does not trigger the page error state.

  Verify with `RosterPageLayout.test.tsx`, covering the inert attribute, the line's states and Retry wiring, and a "Cached" story.

- [x] 4.2 Pass roster and party freshness and Retry through each per-game hook and page: HSR, ZZZ, R1999, P5X, AE, N2E, CZN, SP and Digimon. Verify with each page test: a cached copy renders without the loading state, and Add is inert.
- [x] 4.3 Update `CONTEXT.md` with the terms Load Cache and Freshness, and the read-only-until-fresh rule. Update the `CLAUDE.md` service-layer paragraph and the hooks table. Verify with `npm run format:check`.

## 5. Dashboard

- [x] 5.1 Update `useGrindDashboard` (spec `shared-grind-dashboard`, "Cached brief on open"):
  - seed each game's state from its brief source's cached readers. Load them through `game.brief()`, starting at mount with the persisted user id;
  - add a `freshness` field to each state;
  - start the loads from the persisted user id;
  - keep the generation guard;
  - retry from `cached-error`.

  Verify by extending `useGrindDashboard.test.ts`.

- [x] 5.2 Update `DashboardPage` (spec "Dashboard rows wait for fresh data"):
  - render a `FreshnessBar` in each section;
  - wrap a cached brief in an `inert` wrapper.

  Verify by extending `DashboardPage.test.tsx` and `DashboardPage.stories.tsx`.

## 6. Prefetch

- [x] 6.1 Add `prefetchAll` and `prefetchGame` (D8), for example in `src/lib/prefetch.ts`. Both:
  - read the user id from `peekPersistedUserId()`, and do nothing when it is null;
  - skip games without a `brief`;
  - swallow errors.

  Verify with a unit test for no user, a single game and every game.

- [x] 6.2 Wire the triggers:
  - the idle prefetch on the signed-in `SelectionPage`;
  - `onPointerEnter` and `onFocus` on the Navbar Dashboard link, GameSwitcher entries and Selection cards.

  Verify with tests in `SelectionPage.test.tsx`, `Navbar.test.tsx` and `GameSwitcher.test.tsx` that spy on the prefetch module.

## 7. Integration

- [x] 7.1 Add a Playwright case in `tests/dashboard.spec.ts`:
  - seed a cache entry;
  - delay the REST routes;
  - assert that the briefs and the "Refreshing…" line show before the routes resolve, that row clicks are inert, and that the line hides afterwards;
  - add a sign-out case asserting no `gt-cache:` keys remain.

  Verify that `npm run test:e2e` passes on all 3 browsers.

- [x] 7.2 Run `npx openspec validate --all`, `npm run lint`, `npm run test` and `npm run build`; all must pass.

## 8. Hardening (supersedes the early-paint parts of 2.x, 3.3 and 5.1)

- [x] 8.1 Show a cached copy only for a confirmed session: `useLoadUserId` returns null while auth settles, and the layout and dashboard drop their early-paint paths (D6). Keep the head start with `warmForPath`, called from `main.tsx` at boot. Verify with hook, layout, page and prefetch tests.
- [x] 8.2 Add `settleCache(userId)` and call it from `useAuth` on every auth outcome, including a failed check: prune other users' entries, clear all when signed out, store rows only for the settled user (D9). Verify with `loadCache.test.ts` and `useAuth.test.ts`.
- [x] 8.3 Expire entries older than 7 days on read and on settle (`MAX_AGE_MS`). Verify with `loadCache.test.ts`.
- [x] 8.4 Add a Playwright case: an expired session whose refresh fails never renders its cached copy, and leaves no `gt-cache:` keys.
- [x] 8.5 Re-run `npx openspec validate --all`, lint, unit tests, build and the full e2e suite.

## Workflow follow-up

Kept out of the checklist because CI fails while an active change has an unchecked task, and these steps can only happen after the merge.

- After deploy, re-measure on prod using the method in proposal.md, after a 40 s idle. Verify that the dashboard's first paint of the briefs comes before the first REST response, and that its time to fresh is no worse than the 2.2–3.0 s baseline. Record the numbers in the PR.
- Archive the change after the PR merges.
