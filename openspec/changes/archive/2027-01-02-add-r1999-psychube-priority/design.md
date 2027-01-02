# Design

## Context

See proposal.md for motivation. The closest precedent is N2E's preferred Arcs (#197): an ordered
`TEXT[]` on the tracked row, a `PreferenceChain` in `ranked-list` mode, a rank resolver, and the shared
`.pref-match-badge`. R1999 differs in two ways: a Psychube has no id, only a name, and the catalog holds
nothing that restricts which arcanist can equip which Psychube.

## Goals / Non-Goals

**Goals:**

- Reuse the existing ranking pieces without changing any shared component or stylesheet.

**Non-Goals:**

- Adding ids to the Psychube catalog.
- A shared abstraction over the per-game rank resolvers.

## Decisions

**Preferences hold Psychube names.** `psychubeName` is already the stored key for the equipped Psychube
and all 133 catalog names are unique, so the resolver is a plain `indexOf` with no catalog lookup. The
other games store ids, so the migration comment says that this column does not. Rejected: adding ids,
which would also mean migrating `psychube_name`.

**An array column, not child rows.** `psychube_preferences TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`
saves in one column update through the existing debounced field path.

**Duplicates are removed in the field updater.** `updatePsychubePreferences` uses `makeFieldUpdater` with
the same order-preserving transform as N2E's `updateArcPreferences`.

**Every Psychube is offered.** Any arcanist can equip any Psychube. The catalog's `tag`
is always `None`, so it could not drive a filter. The picker and the ranking share one option list in
catalog order: rarity, then name.

**The Psychube's 25 points split 10 / 10 / 5.** Level 10, match 10, Amplification 5. Level and match are then
what N2E gives its Arc. Amplification is the smallest because it improves a Psychube that already works. There
is no "equipped" part, because all three score 0 with nothing equipped. Rejected: 15 / 5 / 5, which would
halve what the right Psychube is worth compared with the other games.

Amplification uses `ladderProgress(amplification, 1, max)`, so each rung is worth 1.25. Like level, it counts
for whichever Psychube is equipped, on or off the list. The match part uses the shared `rankTerm`, with
`target: { name: 'Psychube' }` driving the marker. Euphoria's weight is dropped for arcanists without it and
the rest rescaled.

**Copy ranks are excluded by default and opted in per rank.** The test is whether the game lets players raise
the rank to its maximum without pulling for copies, for the items of that kind in general and not only for a
few shop or low-rarity ones. A rank that passes gets a part whose points come from its item's existing total.
Amplification passes. The maintainer confirmed that the equipment ranks of the other games all need duplicates,
so they stay out. Character copy ranks, including R1999 Portrait, stay out too.

**The badge outranks the name.** A static line does not wrap and cuts off its end, which is where the badge
sits, and this line already carries a name, a level and an Amplification. The line's content goes in an
R1999-only flex wrapper in which only the name shrinks. Rejected: a second summary line, which would make
every card taller for one badge.

**Amplification opens a gap of kind `finite`.** It is a `levelGap` after "Psychube Lv", open only while a
Psychube is equipped, so an empty slot stays one gap. `finite` fits because A5 is a known target that can be
reached without pulls, and it puts the gap in the Grind Brief. Rejected: `blocked`, which is for work that
cannot be done by playing. The compact tile's glance order does not change; it leaves out the Psychube's level
too.

**A stored Amplification of 0 loads as A1.** The column was created with a default of 0, and a later migration
reset rows to 0, so old rows can still hold it. The game's lowest rank is A1, and the new gap would otherwise read
`Amplify 0/5`. The service raises the value on load, so no data migration is needed.

**No gap for an off-build Psychube.** HSR, AE and N2E open none either. So an arcanist can have no open gaps and
still be below 100%.

## Risks / Trade-offs

- [The app deploys before the column exists] → every R1999 roster load fails. Apply the migration first.
- [Completion drops for existing arcanists] → intended. The `No Psychube target` marker says why.
- [Arcanists in a party that were finished return to the Priority view while below A5] → intended.
- [A Psychube is renamed upstream] → a stored preference stops matching, as the equipped Psychube already
  would. Its row stays in the list and can be changed or removed. Accepted as rare.
- [The ranked list is a native select with 133 options] → the equip picker already works this way.

## Migration Plan

1. In `jonzone-supabase`, add `20270104000000_game_add_r1999_psychube_preferences.sql` with the
   `ALTER TABLE`. The timestamp sorts after the newest migration, `20270103000000`. `load_game_rows`
   returns whole rows and no RPC writes the column, so no function changes.
2. Apply it to the shared Supabase project.
3. Merge the game-tracker change.

Rollback: revert the app change. The unread column can stay.
