# Design

## Context

- `P5xTrackedThief` tracks `level` (1–80), `mindscapeProgress` (0–2) and `skillProgress` (0–2).
  Both progress fields are ordered single values edited by a `SegmentedButtons` row with
  `allowDeselect`.
- `useThieves` declares updaters with `makeFieldUpdater(field, { clamp })`; level uses `[1, 80]`.
- `thiefService` lists columns explicitly in `select` and `insertDefaults`.
- The DB constraint is `p5x_tracked_thieves_level_check CHECK (level >= 1 AND level <= 80)`
  (name confirmed in the 2026-11-21 schema dump). `weapon_level` has its own check and stays 80.
- The collapsed card reserves a fixed two-line chip row ("P5X card fixed-height collapsed
  summary"). Today there are at most six fixed-width chips.

## Goals / Non-Goals

**Goals:**

- Track Core progress per Thief with one ordered value.
- Let level reach the cap the Thief's Core stage unlocks, without ever silently changing a stored
  level.

**Non-Goals:**

- Release gating per Core feature, and Element Skill tiers.
- Any weapon level change.

## Decisions

### D1. One ordered field, 0–5

`mindscapeCoreProgress` with DB column `mindscape_core_progress SMALLINT NOT NULL DEFAULT 0
CHECK (0..5)`. Stages are monotone in game (each needs the one before), so one value covers every
legal state, the same model as `mindscapeProgress`. Element Skill stages later widen the CHECK.

- **Rejected:** a column per stage. It allows impossible combinations and needs more migrations.

### D2. The cap is derived, never stored, never a clamp

`p5xLevelCap({ hasMindscapeCore, mindscapeCoreProgress })` in `src/utils/` returns 80, then 90 at
stage ≥ 2, then 100 at stage ≥ 3. A Thief without `hasMindscapeCore` is capped at 80 whatever its
stored progress (a flag cleared with `--allow-removals` keeps the value but stops it counting).

- The hook clamps level to the absolute `[1, 100]` only.
- Lowering Core progress never rewrites level. A level above the cap is flagged instead.
- **Rejected:** clamping level when progress drops. It destroys data on a misclick.

### D3. Over-cap display

- Readout: `Level` section value `{level} / {cap}`, plus a `⚠` and a title explaining the cap when
  `level > cap`.
- Slider: `max = max(cap, level)`. A native range input pins an over-max value to its max, so the
  first drag would silently lower the level. Widening `max` to the stored level avoids that.
- Gradient: `getProgressStyle(level, 1, cap)` for the chip and the slider fill; over cap reads as
  full.

### D4. Card section and chip

- Section "Mindscape Core" below the Mindscape section, only when `hasMindscapeCore`. One
  `SegmentedButtons` row, `coloring="investment"`, `fill="cumulative"` (ZZZ Core Skill precedent:
  each stage needs the one before), `size="compact"`, `allowDeselect`. Five options labelled `Act`,
  `Adv 1`, `Adv 2`, `Amp 1`, `Amp 2`, each with the in-game stage name as `title` (tooltip and
  accessible name — a new optional `SegmentedOption.title`). Value readout: the active short label,
  or `—` at 0.
- Found while applying: the full stage names overflow the row at the 280 px desktop minimum card
  width, and a full-name readout wraps the section header. Short labels, compact size and
  `nowrap` fit one line at 280 px.
- Chip: `Core {n}` for 1–4 and `Core ✓` at 5, colored by `getProgressStyle(n, 0, 5)`, placed right
  after the Mindscape chip. Shown only when `hasMindscapeCore` and the value is above 0.
- Summary order becomes Level → Awareness → Weapon → Mindscape → Core → Revelations → Skills.

### D5. Core filter facet

A `one`-mode "Core" facet between Mindscape and Revelations in `P5xPage`, mirroring the Mindscape
facet: `Not activated` keeps eligible Thieves at stage 0, `Unfinished` keeps eligible Thieves at
stages 1–4. Both predicates require `hasMindscapeCore`, so a Thief that cannot have a Core never
shows up as missing one. Card edits release through the existing projection hold, so a card whose
stage changes mid-filter is held with the ghost tag like the Mindscape chips.

- **Rejected:** a third chip for the level cap (`Under Adv 2`). It overlaps `Unfinished` and makes
  the facet a three-way split for little gain.

### D6. Deploy order

The migration is applied to the shared Supabase project before the app PR merges. A task blocks
the merge on it.

## Risks / Trade-offs

- [A seventh chip may push the worst-case chip row to three lines and break the fixed two-line
  reserve] → A task measures the worst case (all seven chips) at the narrowest grid card width. If
  it overflows, implementation pauses and the chip folds into the Mindscape chip instead.
- [Five long labels may not fit one segmented row on a narrow card] → Confirmed while applying;
  the short-label fallback is now the design (D4).
- [Dense rows clip on narrow cards] → Found while verifying: the seven-rung Awareness (A0–A6) row
  already clipped at the 280 px desktop width, and Awareness and Forge clipped at 240 px. Fixed in
  P5X CSS: those rows are `compact` with no side padding, and the Core row drops side padding and
  wraps whole rungs only when it cannot fit (240 px only). Checked at 240 / 280 / 360 px.
- [At the 240 px mobile minimum (a narrow band of viewports ≤ 768 px) the collapsed chip row wraps
  to three lines] → Accepted. It already did with the six pre-existing chips; the chip widths come
  from the shared `.stat-chip` rule, so two lines there would need a cross-game chip change. The
  seven-chip worst case fits the two-line reserve at 280 px.
- [App deployed before the migration breaks every P5X load] → D6 deploy gate.
