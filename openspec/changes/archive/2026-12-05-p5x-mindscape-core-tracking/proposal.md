# Proposal

## Why

Mindscape Core is live on global Ver. 4.14. PR #128 and #129 settled which Thieves are eligible:
`hasMindscapeCore` on the catalog, sourced from Lufelnet. Nothing tracks a player's progress on it
yet, and the level field still stops at 80. That is wrong for any Thief whose Core Advancement
raised the cap to 90 or 100.

## What Changes

- **New tracked field `mindscapeCoreProgress`**, an ordered value 0–5 like the existing
  `mindscapeProgress` and `skillProgress`:

  | value | stage           | level cap |
  | ----- | --------------- | --------- |
  | 0     | none            | 80        |
  | 1     | Activated       | 80        |
  | 2     | Advancement 1   | 90        |
  | 3     | Advancement 2   | 100       |
  | 4     | Amplification 1 | 100       |
  | 5     | Amplification 2 | 100       |

  Every stage up to Amplification 2 is treated as released. Element Skill 1/2 come later by
  widening the range. There is no per-feature release gating.

- **Level range 1–100.** The DB CHECK and the hook clamp move from 80 to 100. The per-Thief cap
  (80/90/100) comes from one pure helper. It drives the level slider, the `Level` readout and the
  `Lv` chip gradient. It never clamps: a level above the Thief's cap is kept and flagged.
- **Card:** a "Mindscape Core" edit section below Mindscape, shown only when the catalog sets
  `hasMindscapeCore`, and a `Core {n}` summary chip after the Mindscape chip.
- **Migration** in `jonzone-supabase`: adds the column, and replaces `p5x_tracked_thieves_level_check`
  with `1..100`. It must be applied before this app change reaches `main`.
- **Roster filter:** a "Core" facet (`one` mode) after Mindscape, with chips `Not activated` (eligible, stage 0) and `Unfinished` (eligible, stages 1–4). Ineligible Thieves never match.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `p5x-thief-detail`: the level field widens to 1–100 with a Core-derived cap; adds the Core
  progress field, its edit section, its summary chip, the over-cap flag, and a Core roster filter facet.

## Impact

- **Code:** `src/types.ts`, `thiefService.ts`, `useThieves.ts`, `ThiefCard.tsx` (+ CSS if needed),
  `P5xPage.tsx` (filter facet), a new cap helper with tests, and P5X test fixtures.
- **DB:** one migration in `jonzone-supabase` (column + level CHECK). `weapon_level` stays 1–80.
- **Deploy order:** the migration first. The service `select` names the new column, so an app
  deployed before the column exists fails every P5X roster load.
- **Docs:** `CONTEXT.md` Mindscape Core entry ("not yet tracked" becomes the field).
