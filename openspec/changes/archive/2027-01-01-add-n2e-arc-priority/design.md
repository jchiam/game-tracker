# Design

## Context

See proposal.md for motivation. Five games already rank their weapon analog. The closest precedent is
Silver Palace: an ordered `TEXT[]` of catalog ids on the character row, a `PreferenceChain` in
`ranked-list` mode, a rank resolver, and the shared `.pref-match-badge`. NTE already stores `arcId`
as a catalog id, so nothing has to be bridged.

Every character's `arcType` now exists among the Arc types (#195, guarded by `arcs.test.ts`), which
makes filtering by type safe.

## Goals / Non-Goals

**Goals:**

- Reuse the existing ranking pieces without changing any shared component.

**Non-Goals:**

- A shared abstraction over the per-game rank resolvers.
- Tracking off-type Arcs as a deliberate choice.

## Decisions

**An array column, not child rows.** `arc_preferences TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]` saves
in one column update and goes through the existing debounced field path. Child tables, as used for
cartridge stats, would need a delete and reinsert, and exist there only to hold operators.

**Duplicates are removed in the field updater.** `updateArcPreferences` uses `makeFieldUpdater` with
the same order-preserving transform as SP's `updateMotivePreferences`. The ranked list also prevents
duplicates, but the updater is the one path every write takes.

**One filtered option list feeds the picker and the ranking.** Both start from
`ALL_ARCS.filter((a) => a.arcType === character.arcType)` in catalog order, which is already S, A, B
and then by name. Only the picker appends an equipped off-type Arc. Appending it to the ranking too,
as SP does, would let a blocked Arc be ranked. Option labels stay `{name} ({rarity} · {arcType})`, so
an appended off-type Arc can be told apart.

**Two summary lines.** `GameCardShell` already accepts an array for `summaryLine`, and HSR and SP use
it. Both lines always render, with a dash when empty, so card height stays uniform. The shell measures
the summary's height itself, so the spec's fixed 100px budget is out of date and is replaced. Rejected: keeping
one line, because an Arc name, a badge and a cartridge name do not fit at narrow widths.

**Weights follow HSR's Light Cone.** HSR gives its Light Cone 22.5: level 10 and match 12.5. NTE gives
its Arc 20: level 10 and match 10. There is no "Arc equipped" part because a match already requires
an equipped Arc. The Arc's total stays at 20, so no points move to or from other parts. Arc match uses
the shared `rankTerm`, with `target: { name: 'Arc' }` driving the no-target marker.

**No Priority gap.** HSR and AE do not open a gap for an off-build item. The existing "No Arc" and
"Arc Lv" gaps stay as they are.

## Risks / Trade-offs

- [The app deploys before the column exists] → every NTE roster load fails. Apply the migration first.
- [Completion drops by up to 10 points for existing characters] → intended. The `No Arc target` marker
  says why.
- [A second summary line makes every NTE card taller] → check at 375px and desktop widths that
  nothing is clipped.
- [A data update changes a character's or Arc's type] → a stored ranking may hold an Arc that is no
  longer offered. Its row's select would then have no matching option and not show the Arc's
  name, as in the other ranked lists. The row can still be changed or removed. Accepted as rare.

## Migration Plan

1. In `jonzone-supabase`, add `YYYYMMDD000000_game_add_n2e_arc_preferences.sql` with the
   `ALTER TABLE`. `load_game_rows` returns whole rows and no RPC writes the column, so no function
   changes.
2. Apply it to the shared Supabase project.
3. Merge the game-tracker change.

Rollback: revert the app change. The unread column can stay.
