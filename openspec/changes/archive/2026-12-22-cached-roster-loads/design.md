# Design

## Context

See proposal.md, under Why, for the measurement. How data loads today:

- **Game pages.** Every game page loads through two shared hooks. `useRoster` calls `loadFromDB`, which is `createRosterPersistence(...).load`. `useParties` calls `loadParties`, which is `createPartyPersistence(...).loadParties`. Both hooks wait for `useAuth`. `useRoster` also waits for `isAuthLoading` to clear.
- **The Grind Dashboard.** `useGrindDashboard` calls the same two service functions through each game's `briefSource.ts`. It does this after the session resolves and after `await game.brief()`.
- **`createRosterPersistence.load`.** It runs one PostgREST select, then maps each row. The mapping merges the row into the static catalog with `fromRow`, then applies `extras.mapRow`. The select string is fixed for each game.
- **`createPartyPersistence.loadParties`.** Same pattern: one select plus row mapping.
- **Writes.**
  - Roster writes are debounced patches and RPCs through `usePendingSaves`. They never reload the roster.
  - A party save reloads the parties.

## Goals / Non-Goals

**Goals:**

- One cache mechanism, in the two persistence factories. Every consumer then gets it with no game-specific code: the 9 pages through the shared hooks, and the dashboard through the brief sources.
- First paint from the cache does not depend on any network request, including the auth check.
- No cached data is shown across users.

**Non-Goals:**

- Caching on writes. Writes keep their current round trips.
- Cross-tab live sync of the cache.
- A general data-fetching library such as TanStack Query or SWR. That is a larger migration than this needs; see D1.
- Caching images. The CDN and the browser HTTP cache already handle them.

## Decisions

### D1. Cache raw rows inside the persistence factories, not mapped entities in the hooks

**Approach.**

- `load` and `loadParties` write `{ at, rows }`, using the raw PostgREST `data` array, after a successful select.
- Each factory gains `readCached(userId)`. It maps the stored rows through the same row mapping that `load` uses: the catalog merge, `fromRow` and `extras.mapRow`.
- The roster and party factories both pass through a shared `src/lib/loadCache.ts`.

**Why raw rows:**

- Mapped entities would need serialising, and some carry derived fields.
- A catalog change, such as a renamed or added character, would not reach stale mapped entities. Raw rows are re-mapped against the current catalog each time.

**Alternative: TanStack Query with a persister.** Rejected. It adds a dependency and a second state owner beside `useRoster`'s optimistic state. That would force a rewrite of the add, remove, undo and pending-save flows. Our need is narrow: a read-through cache for two functions.

### D2. Key by user, table and a hash of the select string, in `localStorage`

**Key:** `gt-cache:v1:<userId>:<table>:<hash(select)>`. The hash is a small non-cryptographic string hash, such as FNV-1a.

**Why this key:**

- When a migration adds a column, a release changes the select string, which misses the old entry. No manual version bump is needed.
- The `v1` prefix is reserved for changes to the entry's own envelope format.

**Storage.** `localStorage`:

- The whole cache measures about 160 KB.
- Reads are synchronous, so the hooks' initial state can come from the cache in the first render. IndexedDB is asynchronous, so the first frame would be a loader.

**Failure handling:**

- Writes catch quota errors and drop the write.
- On a parse failure or a missing field, the entry is treated as absent.
- Before each write, the writer removes entries for the same user and table under a different select hash. Old shapes therefore don't accumulate across releases.

### D3. In-flight sharing and the 30 s prefetch window live in `loadCache`

**In-flight sharing.** `loadCache` holds a `Map<key, Promise<rows>>` of in-flight selects. `load` goes through `loadCache.fetch(key, runSelect)`: a second caller with the same key gets the same promise. This lets a hover prefetch and the page's own load share one request.

**Prefetch window.** `prefetch(key, runSelect)` skips the request when the stored entry's `at` is under 30 s old. Page loads always fetch: the 30 s window applies to prefetch only. That way, opening a page always revalidates.

### D4. Hooks expose a freshness state, and "cached" means read-only

**Hook state.** `useRoster` and `useParties` gain `freshness`, with this shape:

```
{ status: 'fresh' | 'cached' | 'cached-error', updatedAt: number | null }
```

**Initial state.** The `useState` initialisers call `readCached(userId)`:

- `userId` is the session's user once auth has settled (`useLoadUserId`); null while it is settling, so nothing is read before the session is confirmed (D6).
- On a hit, the initial state is the cached entities, with `isInitialLoad: false` and `status: 'cached'`.
- On a miss, behaviour is unchanged.

**Refetch result:**

- On success, the state is set to the fetched rows, with `status: 'fresh'`.
- On failure:
  - with a cached copy, the status becomes `cached-error`. The copy stays, and `isLoadError` stays false, so the page error state does not replace the roster;
  - without a cached copy, `isLoadError` is set, as today.

**Read-only guard.**

- The mutators return early unless `status === 'fresh'`:
  - in `useRoster`: `addEntity`, `removeEntity`, `restoreEntity`, `queueUpdate` and `queueAction`;
  - in `useParties`: `saveParty` and `deleteParty`;
  - in the per-game party hooks: favorite toggling, which reads `freshness` from `useParties`.
- The guard is a backstop. The UI-level guard is `inert` (D5).

**Why `inert`.** It disables every interactive descendant at once: cards, steppers, buttons and modal triggers. The 9 pages need no per-control `disabled` props. Modals are portals outside the inert subtree, but none can open, because their triggers are inert.

**Retry.** `retryLoad` covers both states:

- from `isLoadError`, behaviour is unchanged;
- from `cached-error`, it refetches and keeps the copy on screen.

### D5. `RosterPageLayout` owns the inert region and the freshness line

**Freshness on the layout.** The layout takes a `freshness` prop. A page combines its roster and party freshness with `combineFreshness`:

- `cached-error` wins;
- otherwise `cached` wins;
- otherwise the page is `fresh`.

The `updatedAt` passed through is the older of the two.

**Inert region.** The toolbar, the brief and the active view's content are made `inert` while the status is not `fresh`. The brief and view sit in a `display: contents` wrapper, so the page layout gains no box. The view tabs stay outside it: switching views is reading, not editing. There is no opacity cue, since the design tokens have no opacity scale; the freshness line says the rest.

**The freshness line.** `FreshnessBar` renders the line in the page header. It is an `aria-live="polite"` region, so changes are announced politely. It does not take `role="status"`, which would clash with `SavingToast`'s status region. The age comes from a small formatter, for example "3 m ago": `Intl.RelativeTimeFormat`'s narrow output varies by browser and locale data, and the spec fixes the wording. It re-renders every 30 s while visible.

**On the dashboard:**

- each `DashboardGame` renders a `FreshnessBar` under its brief, only while not fresh, so a fresh section keeps its spacing;
- a game paints from cache only when both its roster and its parties are cached. Its brief source is a lazy chunk, so the cached paint follows one chunk fetch from the CDN (~15 ms measured), never a Supabase request. The loads, and therefore the chunk imports, start at mount with the persisted user id; no separate preload is needed;
- its `GrindBrief` sits in an `inert` wrapper while cached. This blocks row and Priority-link navigation, as the dashboard spec requires.

### D6. Fetch early, show after auth confirms

**Reading the user id.** `src/lib/persistedSession.ts` exports `peekPersistedUserId()`:

- it reads `localStorage['sb-<project-ref>-auth-token']`, which is supabase-js's default storage key;
- the project ref is the first DNS label of `VITE_SUPABASE_URL`;
- it returns `user.id`, or `null` on any miss or parse error.

It is used only to start fetches early, never to show data.

**Boot warm-up.** `main.tsx` calls `warmForPath(location.pathname)` before rendering: `/dashboard` prefetches every game, a game page its own game, any other path nothing. The hooks' confirmed load then joins the in-flight request (D3) instead of waiting for `getSession()`.

**Showing data.** `useLoadUserId` returns the session's user only once auth has settled. Hooks read the cache and render nothing before that, so a stored session that turns out expired, revoked or someone else's never shows its cached copy.

**Why fetching early is safe.** supabase-js's `fetchWithAuth` awaits the session, refreshing the token if needed, before sending, and RLS authorizes each request by that token, not by the peeked id. Rows are stored only for the user auth settles on (D9).

**Limit.** Auth "confirms" a session that `getSession()` returns. A session revoked elsewhere whose access token has not yet expired (at most its 1 h lifetime) still passes: Supabase access tokens are stateless JWTs, so its REST requests succeed too. The cache adds no exposure there beyond the token itself.

**Alternative: paint from the persisted id before auth settles.** Rejected for security: on a shared device it would briefly show the roster of a session revoked elsewhere.

### D7. Write-follow: refresh the cache after saves drain

**Parties.** A party save already reloads, and that reload writes the cache.

**Roster.** When the roster's pending saves drain to 0 after at least one write, `useRoster` calls the factory's `refreshCache(userId)`. That is a select that writes the cache and does not touch hook state. The same applies after an insert, remove or restore settles.

**Failures.** They are swallowed: the next load revalidates anyway.

**Alternative: patch the cached raw rows locally.** Rejected. The writes span child tables and RPCs, and mirroring each one into raw-row JSON duplicates the server's logic. The refetch is cheap, because the server is warm right after a write.

### D8. Prefetch triggers

**Selection page.** When it mounts signed in, it schedules `prefetchAll()` through `requestIdleCallback`, falling back to `setTimeout(…, 1000)`. Like every prefetch entry point it takes no user id: it uses the settled user, or the persisted one before auth first settles.

**Hover and focus.** `onPointerEnter` and `onFocus` call `prefetchAll` on the Navbar Dashboard link, and `prefetchGame(game)` on GameSwitcher entries and Selection cards.

**How prefetch works.** `prefetchGame` imports the game's `brief` source and calls `prefetchRoster` and `prefetchParties`, which go through the D3 window. Collection-modality games have no brief and are not prefetched.

**No user id.** The functions use the settled user once auth has settled, and `peekPersistedUserId()` only before the first settle (the boot warm-up, D6). When the user is `null`, nothing is prefetched.

### D9. Cache pruning and expiry

`useAuth` calls `settleCache(userId)` on every auth outcome: the `getSession()` result, its failure (as `null`) and every `onAuthStateChange` event. It records the settled user and removes every `gt-cache:` entry that is not that user's or is older than `MAX_AGE_MS` (7 days); settled `null`, it removes them all and forgets in-flight requests.

While a user is settled, `fetchShared` and `refreshEntry` store rows only under that user's keys, so a request still running for another user never writes. Before the first settle, writes are allowed (the boot warm-up).

`readEntry` deletes and ignores an expired entry, so an abandoned device stops showing old rows even without an auth event. Prefetch uses the settled user once there is one, and does nothing when it is `null`.

## Risks / Trade-offs

- **[A storage-key change in supabase-js breaks `peekPersistedUserId`]** → It degrades to `null`: the boot warm-up does nothing and loads start after auth, about 300 ms slower. A unit test pins the expected key format so an upgrade surfaces it.
- **[Stale copy misleads during the read-only window]** → The freshness line shows the age, and editing is impossible until the data is fresh.
- **[Read-only window feels like lag when the server is cold]** → It lasts at most as long as today's loader. The difference is that content is visible meanwhile.
- **[`inert` support]** → It is in every evergreen browser, including Safari 15.5+. The hook guards are a backstop.
- **[Private data persists in `localStorage`]** → It is the same user's own data, next to the session token that is far more sensitive. It is removed when auth settles on anyone else or nobody, and after 7 days. No secrets are stored: the rows hold no tokens.
- **[StrictMode double effects in dev]** → In-flight sharing (D3) dedupes the doubled loads.
- **[Two tabs editing]** → Each tab revalidates on load. The cache is a starting point, never a source of truth.

## Migration Plan

- **Client-only.** No schema change.
- **First deploy.** Users see today's behaviour once, then cached paints from the next visit.
- **Rollback.** Revert the release. Leftover `gt-cache:` keys are harmless, and the next sign-out clears them.
