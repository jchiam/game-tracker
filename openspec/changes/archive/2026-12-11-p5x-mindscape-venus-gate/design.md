# Design

## Context

`mindscapeProgress` is a 0–2 ordered field:

- **Type:** `src/types.ts:318`.
- **Updater:** `makeFieldUpdater('mindscapeProgress', { clamp: [0, 2] })` at `src/hooks/persona-5-phantom-x/useThieves.ts:71`.
- **Column map:** `thiefService.ts:20`.
- **Database:** `p5x_tracked_thieves.mindscape_progress SMALLINT NOT NULL DEFAULT 0 CHECK (mindscape_progress BETWEEN 0 AND 2)`, created inline (so the constraint name is auto-generated) in `jonzone-supabase/supabase/migrations/20260810000000_p5x_split_mindscape.sql`.

The card renders the field in three places (`ThiefCard.tsx`): the `MINDSCAPE_OPTIONS` segmented row, the `ProgressSection` value readout, and a summary `StatChip` coloured by `getProgressStyle(v, 0, 2)`. The P5X filter facet `mindscape` (`P5xPage.tsx:50`) is `one` mode with `No Outer` (`=== 0`) and `No Inner` (`=== 1`).

For the reasons behind this change, see proposal.md. Behaviour is defined in `specs/p5x-thief-detail`.

## Goals / Non-Goals

**Goals:**

- One ordered field still encodes the whole progression. There are no new columns and no second boolean.
- Mirror the existing Skills item-gate vocabulary (`🌹 Gated`, `🌹 Rose-gated`) so the two rare-item gates read the same.

**Non-Goals:**

- Tracking Venus Gem counts or inventory.
- Coupling Mindscape Core, the level cap, or scoring to the new state.
- Cross-facet OR ("waiting on either rare item").

## Decisions

### D1. Insert the gate as state 2 and shift the whole tree to 3

- The order stays monotone: `0 → 1 → 2 (gate) → 3`. Every predicate stays a single equality or range, and the segmented row fills cumulatively.
- _Alternative considered:_ a separate `venusGated` boolean. Rejected: it allows an invalid combination (gated with Outer not done) and needs a second column and updater.

### D2. Migration: replace the CHECK constraint, then remap

New file `jonzone-supabase/supabase/migrations/YYYYMMDD000000_game_p5x_mindscape_venus_gate.sql`, following the `game_` prefix convention:

```sql
ALTER TABLE p5x_tracked_thieves
  DROP CONSTRAINT p5x_tracked_thieves_mindscape_progress_check;
UPDATE p5x_tracked_thieves SET mindscape_progress = 3 WHERE mindscape_progress = 2;
ALTER TABLE p5x_tracked_thieves
  ADD CONSTRAINT p5x_tracked_thieves_mindscape_progress_check
    CHECK (mindscape_progress BETWEEN 0 AND 3);
```

- The constraint name is Postgres's default for an inline column CHECK. Verify it with `\d p5x_tracked_thieves` on the throwaway `postgres:16` replay before relying on it.
- The `UPDATE` runs between the drop and the re-add, so the remap is not blocked. It runs once, so re-running is safe only on a fresh history (normal migration semantics).
- Rows at `1` are untouched. The user re-marks Gem-gated Thieves by hand.
- _Alternative considered:_ `ALTER … ADD CHECK` without dropping. Rejected: the old `0..2` CHECK would still reject `3`.

### D3. Deploy order: migration first, then app

- **App first:** writes of `3` fail the old CHECK, and the optimistic update rolls back with an error toast. Unacceptable.
- **Migration first:** the old app reads `3` and its `=== 2 ? 'MS ✓' : 'MS O'` ternary shows `MS O` for maxed Thieves until the new app deploys. This is cosmetic and read-only, and the old updater still clamps writes to 0–2. Acceptable for the short gap.

### D4. Card presentation, as data tables in `ThiefCard`

| value | segmented option | section readout | summary chip |
| ----- | ---------------- | --------------- | ------------ |
| 0     | (none)           | `—`             | (no chip)    |
| 1     | `Outer`          | `Outer`         | `MS O`       |
| 2     | `Inner`          | `Venus-gated`   | `💎 Gated`   |
| 3     | `💎 Venus`       | `Maxed`         | `MS ✓`       |

- Readout and chip labels come from one lookup per value instead of nested ternaries. This avoids the bug class where the old app shows `MS O` for `3`.
- The gradient becomes `getProgressStyle(v, 0, 3)`.
- The Skills row is a separate `SKILL_OPTIONS` list and is unchanged. The comment saying both rows are "two-milestone" is updated.

### D5. Filter facet: three chips, `one` mode

`No Outer` (`=== 0`), `Inner pending` (`=== 1`), `💎 Venus-gated` (`=== 2`), all within the same `mindscape` facet. Shared `useRosterView` handles three-member `one` facets already (exclusivity clears every sibling), and the layout joins any number of chips into one segment, so no shared-code change is needed.

### D6. Phones: facet labels stack above their chips

Measured at 375px: the chips cell next to the label column is 234px wide, and the trio is 261px. A joined `one` facet never wraps, so the editor scrolled sideways. At 600px and below, `.filter-row` collapses to one column, so each label sits above its chips and the chips get the full 322px. This changes every game's filter editor on phones, so it is a MODIFIED requirement on `roster-predicate-filter` ("Filter row within the filter editor"). Wider viewports keep the aligned label column.

- Stacking removes the label column that grouped each row, so on phones facets are separated explicitly. A label sits `--spacing-xs` above its own chips. Consecutive facets are `--spacing-sm` apart, plus `--spacing-sm` of padding below a hairline `--color-ui-border` divider. The gap above a label is therefore four times the gap between the label and its chips.

- _Alternatives considered:_ shorter P5X chip labels (about 230px, too tight), and smaller chip padding on phones (smaller tap targets). The user chose stacking.

## Risks / Trade-offs

- [The auto-generated constraint name differs from the assumed one] → Verify it on the container replay (D2). If it differs, use the actual name.
- [The user forgets to re-mark Gem-gated Thieves still at `1`] → Accepted. The `Inner pending` chip lists exactly those Thieves, which makes re-marking a one-pass sweep.
- [A three-chip joined segment overflows the editor at 375px] → Confirmed by measurement and resolved by D6.

## Migration Plan

1. Open a PR in `jonzone-supabase` with the migration. Its CI replays the history. Replay it locally on `postgres:16` as well to confirm the constraint name and the remap.
2. Merge and apply to Supabase. Confirm that `SELECT mindscape_progress, count(*) … GROUP BY 1` shows no `2`.
3. Merge the app PR. Vercel deploys main.
4. Rollback: revert the app first. Then run a reverse migration (`UPDATE … SET 2 WHERE IN (2, 3)`, then restore the 0..2 CHECK). That folds Venus-gated back into the whole tree, which loses information, so take a backup dump first.
