# Proposal

## Why

The Grind Dashboard takes about 3 s to show anything on every visit. A production measurement (2026-12-22) traced the delay to Supabase, not the app. After roughly 15–40 s without requests, the dashboard's 16 parallel REST queries take 1.8–2.6 s. Warm, the same 16 queries take 145–196 ms. The JS chunks (~15 ms), the payload (158 KB for every game) and the images (~40 ms) are not the cost. A user always arrives after an idle period, so every visit pays the cold path. Every game page pays it too.

## What Changes

- **Last-loaded copy, refreshed in the background.** Each roster and party load stores its raw rows in `localStorage`. The key is user id + table + a hash of the select string, so a changed select never reads an old shape. On the next visit the dashboard and game pages render that copy straight away, then refetch and swap in the fresh rows.
- **Read-only until fresh.** While a page shows the cached copy, it cannot be edited:
  - its roster and party content is inert;
  - the roster and party hooks ignore mutations.
    Editing returns once the fresh rows arrive.
- **Freshness indicator.** Shown wherever a cached copy is on screen: each dashboard game section, and the game page header. It reads "Updated 3 m ago · Refreshing…" while the refetch runs. If the refetch fails, it reads "Couldn't refresh · Retry" and the page stays read-only. It hides once the data is fresh.
- **Cached copy follows edits.** Party saves already reload, and so rewrite the cache. Roster edits refetch into the cache in the background once the pending saves drain. A later visit then starts from the edited state.
- **Prefetch on intent.** For a signed-in user, warm the cache and the server before navigation:
  - on the Selection page when the browser is idle;
  - on hover or focus of the Dashboard link, a GameSwitcher entry or a Selection page card.

  Concurrent loads of the same table share one in-flight request. A cache entry under 30 s old is not refetched.

- **Start fetching during auth, show after it.** At boot, the opened page's queries start for the user id in the persisted Supabase session, saving about 300 ms of `getSession()` wait. Nothing renders until auth confirms the session: a cached copy is never shown for an expired or revoked one.
- **Cache holds only the confirmed user's recent rows.** Whenever auth settles, every entry not belonging to the settled user is removed (all of them when signed out or when the check fails), and entries older than 7 days are deleted.

Out of scope:

- Server-side warmth: compute size, keep-warm pings, PostgREST pool settings.
- A single combined request: measured at 1.7 s cold and 1.0 s warm, so rejected.

## Capabilities

### New Capabilities

- `shared-load-cache`: the per-user cache of raw roster and party rows, covering:
  - cache keys and invalidation by select shape;
  - read-cached and refetch semantics;
  - in-flight request sharing and the freshness window;
  - intent prefetch;
  - the persisted-session user id;
  - clearing on sign-out;
  - the freshness indicator component.

### Modified Capabilities

- `shared-roster`: loading the roster on session change first renders the cached copy, read-only, then refreshes. Roster mutations are ignored until the data is fresh.
- `shared-parties`: loading parties on session change gets the same cached-then-fresh behaviour and read-only guard.
- `shared-grind-dashboard`: under independent per-game loading, a game with a cached copy shows its brief at once, with a per-section freshness indicator, instead of a loading indicator.
- `shared-auth`: sign-out also clears the load cache.

## Impact

- **New:**
  - `src/lib/loadCache.ts`: storage, keys, the freshness window, in-flight sharing, clearing.
  - `src/lib/persistedSession.ts`: reads the user id from the persisted session.
  - `src/components/FreshnessBar.tsx`, with its CSS, tests and story.
- **Modified:**
  - Services: `src/services/rosterPersistence.ts`, which gains `readCached` on the roster and party factories, a cache write on load, and a cache-only refresh.
  - Hooks:
    - `src/hooks/useRoster.ts` and `src/hooks/useParties.ts`: freshness state, mutation guards, and refreshing the cache after edits;
    - `src/hooks/useGrindDashboard.ts`;
    - `src/hooks/useAuth.ts`: clears the cache on sign-out.
  - Dashboard: `src/lib/briefSource.ts` and the 8 `src/pages/<game>/briefSource.ts` files, which gain cached readers; `src/pages/dashboard/DashboardPage.tsx`.
  - Pages and layout: `src/components/RosterPageLayout.tsx` (freshness prop, inert content); all 9 game pages, which pass freshness through. Digimon is included because it shares `useRoster` and the layout.
  - Prefetch triggers: `src/pages/SelectionPage.tsx`, `src/components/Navbar.tsx` and `src/components/GameSwitcher.tsx`.
- **Docs:** `CONTEXT.md` gains the terms Load Cache and Freshness. `CLAUDE.md` gains the service-layer and hook notes.
- **Not affected:**
  - no migrations;
  - no new dependencies;
  - no new external origins or CSP change.
