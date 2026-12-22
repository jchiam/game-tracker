# Design

## Context

See `proposal.md` for the measurements and motivation.

- Every roster game has two load queries, built by `createRosterPersistence` and `createPartyPersistence` in `src/services/rosterPersistence.ts`. Each is a PostgREST select with embedded child tables: all to-many, at most two levels deep (for example `hsr_tracked_characters` → `hsr_equipped_relics` → `hsr_relic_substats`; parties → members).
- A Load Cache entry is keyed by user, table and a hash of the select string. The mapping from raw rows to entities reads named columns and child arrays keyed by the child table's name.
- The dashboard (`useGrindDashboard`) and the warm-up (`prefetchAll`) call each game's `BriefSource`, two queries per game, all in parallel.
- Migrations live in the `jonzone-supabase` repo. Existing RPCs take table names as arguments, are `SECURITY INVOKER`, and check every name with `assert_game_table`.
- The Supabase client aborts a request after 10 s.

## Goals / Non-Goals

**Goals:**

- One database connection and one HTTP round trip for the whole dashboard load.
- No per-game SQL: adding a game or changing a select must not need a new migration.
- Game pages keep painting from the entries the dashboard stores.

**Non-Goals:**

- Changing how game pages load (two queries, 2-wide, is not the problem).
- Keeping the server warm, or tuning client concurrency.
- Shrinking the cached payload.

## Decisions

### D1. One generic function, described by the client

Add `load_game_rows(p_queries jsonb) returns jsonb` (`SECURITY INVOKER`, `STABLE`). `p_queries` is a list of query descriptions:

```json
{
  "table": "hsr_tracked_characters",
  "order_desc": null,
  "children": [
    { "table": "hsr_equipped_relics", "children": [{ "table": "hsr_relic_substats" }] },
    { "table": "hsr_build_preference_main_stats" }
  ]
}
```

It returns one object keyed by root table, each value the list of that table's rows. A row is the whole table row as JSON, plus one array per child keyed by the child table's name, which is the shape the PostgREST embed produces.

- Root rows are filtered by `profile_id = (select auth.uid())::text`. The function takes no user argument.
- Every table name passes `assert_game_table` and is quoted with `format('%I')`. Nesting deeper than two levels is rejected.
- The link between a child and its parent is the single foreign key between the two tables, looked up in the catalog. Zero or several foreign keys raise an error.
- Child tables keep their own RLS policies, so the function adds no access the caller lacks.
- `order_desc` names an optional root column to sort by, descending (parties use `created_at`).

Alternatives considered:

- **A hand-written function per game shape.** Rejected: every select change would need a migration in another repo, applied before the app merges.
- **A PostgREST embed through `user_profiles`.** Measured earlier at 1.0 s warm; rejected then and still.
- **Passing column lists.** Rejected: it widens the dynamic-SQL surface for a small saving. Rows carry every column; the mapping ignores the ones it does not read, and the cache entry grows somewhat.

### D2. The query description is derived from the select string

A small parser turns a select string into the description's table tree (`name ( ... )` nesting; column names are dropped). The select string stays the single source of truth, so the description cannot drift from the query a game page sends. Unit tests cover every game's select.

Alternative: declare the tree in each service config. Rejected: two descriptions of one query to keep in step.

### D3. Factories expose a combined-load handle

Both persistence factories return a handle next to their existing functions:

- `query`, the description derived from the select string;
- `key(userId)`, the query's own cache key. The combined load stores rows under it with `storeRows` in `src/lib/loadCache.ts`, which applies the existing guards (newer entry wins, settled user only, sign-out epoch);
- `map(rows)`, the same mapping `load` uses.

`BriefSource` gains `roster` and `parties` handles. A new service module, `src/services/dashboardLoad.ts`, takes a list of sources, sends one `supabase.rpc('load_game_rows')`, stores each table's rows through its handle and returns the mapped entities and parties per game. A table missing from the response is an error.

`BriefSource.loadRoster` and `loadParties` are removed if nothing else uses them; `prefetch` stays for single-game hovers.

### D4. One shared in-flight request

`dashboardLoad` keeps one in-flight promise per user. The boot warm-up, the Dashboard-link and Selection-page prefetches and the dashboard hook all go through it, so overlapping callers share one request. The prefetch entry point returns early when every handle's entry is under `PREFETCH_FRESH_MS` old. A game page that opens during the request still sends its own two queries; that is 2-wide and acceptable.

The warm-up can also finish just before the dashboard mounts (always so against a fast or stubbed server). A load that starts within 5 s of the finished boot warm-up therefore reuses its rows, but only while every query's cache entry still carries that request's start time. Only the boot request is reusable: no edit can precede it, whereas a hover prefetch may have read rows from before a debounced save that is still queued. The kept rows are dropped when auth settles on another user or signed out. Found during implementation, when the e2e suite counted two requests on a plain open.

### D5. The hook loads all games as one unit

`useGrindDashboard` resolves every game's source, paints each game's cached copy as it does now, then awaits the one combined load.

- Success sets every game to fresh.
- Failure marks every cached game `cached-error` and every other game `error`.
- `retry` takes no game: it reloads everything. The per-game generation counters collapse into one.

The 8 source modules are loaded before the request can be sent. That is the same wait the per-game warm-up has today.

### D6. One automatic retry, only without a server response

`dashboardLoad` retries once, immediately, when the first attempt fails with no HTTP status (the 10 s abort or a network error). A PostgREST error response is not retried: it would fail the same way. The shared in-flight promise covers both attempts, so callers see one outcome.

### D7. Measure before wiring the app

After the migration is applied to production and before any app code depends on it, call the function from a signed-in production tab with the real 16 descriptions: three cold calls (40 s idle before each) and three warm ones.

- **Go** when the cold median is at most 1.5 s and the warm median at most 400 ms.
- **No-go** otherwise: stop and revise this change to send the existing queries one after another (measured at 1.3 s cold), which needs no function.

**Result (2026-12-22, production, the real 16 descriptions): go.**

| Call                        | Times (ms)                   | Median |
| --------------------------- | ---------------------------- | ------ |
| Cold, 40 s idle before each | 1,003, 695, 770              | 770    |
| Warm                        | 668, 255, 214, 359, 448, 250 | 305    |

The response is 264 KB for the whole account, against 150 KB in the current cache entries. Both are far below the localStorage quota.

## Risks / Trade-offs

- [The function is not faster than 16 queries] → D7 gates the app work on a production measurement, with a fallback that needs no server change.
- [The inferred cause is wrong] → the gate measures the outcome, not the cause, so the decision does not depend on it.
- [All games fail together] → accepted. Cached copies stay on screen, and one retry covers the common timeout case.
- [A child table's row order differs from the embed's] → embeds are unordered today, so the mapping must not depend on order; confirmed per game by the "same result" tests against fixture rows.
- [Whole rows enlarge cache entries] → storage errors are already swallowed. Check the total size against the localStorage quota during the D7 measurement.
- [Dynamic SQL] → table names only, every one checked by `assert_game_table` and quoted; no column or value is interpolated. Exercised in a throwaway `postgres:16` container, including a refused table name and a second user's rows.
- [E2e stubs answer per-table requests only] → `tests/dashboard.spec.ts` stubs the function call too.

## Migration Plan

1. Open the migration PR in `jonzone-supabase`; run the container checks. The user merges and applies it.
2. Run the D7 measurement on production. Stop on no-go.
3. Land the app change. The function is already live, so no fallback path is needed in the app.
4. Rollback: revert the app change. The function is unused and harmless; drop it in a later migration if wanted.
