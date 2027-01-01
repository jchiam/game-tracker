# Design

## Context

See proposal.md for motivation. ZZZ's Mindscape is the same mechanic with the same range: an integer
column with a 0–6 check, a clamped field updater, a `SegmentedButtons` row and a summary chip. The
HSR card already uses every one of those pieces for Superimposition.

## Goals / Non-Goals

**Goals:**

- Reuse the existing pieces without changing any shared component.

**Non-Goals:**

- A shared abstraction over the per-game duplicate ranks.
- Deriving trace levels from Eidolons. Traces are one attained flag, so there is nothing to derive.

## Decisions

**One integer, not six toggles.** Eidolons unlock strictly in order, so a rank describes every valid
state. N2E's six awakening toggles would allow states the game does not, such as E3 without E2.

**Column `eidolon`, field `eidolon`.** `eidolon INTEGER NOT NULL DEFAULT 0 CHECK (eidolon >= 0 AND
eidolon <= 6)`, singular like `mindscape` and `psyche`. The default fills existing rows. A nullable
column meaning "not entered yet" was rejected: no other game has that state, and the card would need
an extra display for it.

**Exact fill on the buttons.** Only the selected rank is lit, as in ZZZ's Mindscape and this card's
own Superimposition row. Cumulative fill stays limited to ZZZ's Core Skill.

**Chip after the level chip.** Level, Eidolon, traces, relics matches ZZZ's order and the edit body's
order. `E0` always shows, so every card has the same four chips.

**No scoring changes.** The rules for completion and gaps already leave duplicate ranks out. Tests
cover that Eidolon moves neither.

## Risks / Trade-offs

- [The app deploys before the column exists] → every HSR roster load fails, because the load selects
  columns by name. Apply the migration first.
- [A fourth chip wraps on narrow cards] → check at 375px and desktop widths. The shell measures the
  summary's height, so a wrapped row is not clipped, but collapsed cards should stay the same height.
- [Existing characters show E0 until edited] → accepted. Nothing is scored from it.

## Migration Plan

1. In `jonzone-supabase`, add `YYYYMMDD000000_game_add_hsr_eidolon.sql` with the `ALTER TABLE`, dated
   after the newest existing migration, `20270101000000`. Add the column to `docs/game-tracker.md`.
2. Apply it to the shared Supabase project.
3. Merge the game-tracker change.

Rollback: revert the app change. The unread column can stay.
