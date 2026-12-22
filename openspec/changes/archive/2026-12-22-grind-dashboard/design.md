# Design

## Context

The Grind Brief is a pure derivation (`buildPriority` → `buildGrindBrief`) over a
game's parties, its tracked entities, and its `PriorityViewConfig` (from
`src/pages/<game>/priorityGaps.ts`). Every game exposes a roster loader
(`load<Entities>FromDB(userId)` → `{ live, removed }`, built by
`createRosterPersistence`) and `loadParties(userId)`. The names differ per game; the
shapes do not. `GAMES` in `src/lib/games.ts` is imported eagerly by `App`, while game
pages are lazy chunks. No route reads query parameters today.

## Goals / Non-Goals

**Goals:** one load per game per visit, no new derivation, keep game code split,
reuse `GrindBrief` as is.

**Non-Goals:** a cross-game ranking; editing from the dashboard; PWA install or push
notifications; Digimon; caching between visits.

## Decisions

1. **Lazy `brief` source on the registry entry.** `Game.brief?: () => Promise<BriefSource>`
   where `BriefSource<E> = { config: PriorityViewConfig<E>; loadRoster(userId): Promise<E[]>;
loadParties(userId): Promise<Party[]> }`. Each roster game adds a small
   `src/pages/<game>/briefSource.ts` adapting its service names (`loadRoster` returns
   `.live`), imported with `import()` from `games.ts`. Alternative: a separate dashboard
   registry — rejected, it would be a second game list.
2. **Load with services, not hooks.** The page's `useGrindDashboard(session)` runs one
   async load per game (`Promise.all` of roster and parties, per game independent) into
   a `Record<gameId, idle|loading|error|ready>` state, with `retry(gameId)`. Mounting the
   eight `use<Entities>` hooks would bring pending-save queues, toasts and catalogs for
   a read-only page.
3. **Reuse `GrindBrief`.** Add optional `title` (default "Grind Next") and derive the
   heading id from `useId()`. The dashboard renders it per ready game with
   `onOpenEntity`/`onOpenPriority` calling `navigate`. A ready game with no rows renders
   a compact "Nothing to farm" line instead (the component returns null, so the page
   checks `buildGrindBrief` itself first; the derivation is pure and cheap).
4. **Deep link in its own hook, `useDeepLink`.** Each page calls it with
   `ready` (`!!session && !isInitialLoad && !isPartiesInitialLoad`), its tracked
   entities, `openEntity` and a Priority-view callback. Once `ready` is true it reads
   `open` / `view` via `useSearchParams`, acts, and clears them with
   `setSearchParams(..., { replace: true })`; clearing is what stops a second run.
   Alternative: an option on `useRosterView` (one place owns `openEntity`) —
   rejected because `useRosterView` would then need a router, and its many tests
   render it with a bare `renderHook`. Cost: one call per page.
5. **Route and auth.** `/dashboard` is a lazy route in `App.tsx` beside the game
   routes. The dashboard passes `/dashboard` to `signInWithGoogle` so the OAuth redirect
   returns there (Supabase's redirect allow-list already permits the origin's paths if
   it holds a wildcard; verify in the dashboard).

## Risks / Trade-offs

- [Eight parallel game loads, each with joins] → only on this page, and each is the
  same query the game page already runs; acceptable for one user.
- [A game forgets its `brief` source] → `games.test.tsx` asserts every roster game has
  one and loads a config whose rules are the game page's.
- [Supabase redirect allow-list lacks `/dashboard`] → sign-in falls back to the site
  root; noted in the PR for the maintainer to check.

## Migration Plan

Frontend only; deploys with the normal Vercel push. Rollback is a revert.
