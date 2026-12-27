## Context

N2E already has a done/not-done flag of the same kind: `modulesConfigured` (column
`modules_configured`), wired through the column map in `characterService.ts`, a
`makeFieldUpdater` in `useCharacters.ts`, a `ConfirmCheckbox` in the card and a `flagGap` in
`priorityGaps.ts`. AE's `skillsMaxed` follows the same pattern. This change adds a second flag along
the same path.

Upstream (`everness.info` GraphQL, `Esper.abilities`) lists each Esper's abilities: four combat
abilities that level from 1 to 10, two Passive Skills unlocked once, an optional peculiarity with no
levels, and one or two Life Skills. The data pipeline does not need any of it for a flag.

Migrations live in the separate `jonzone-supabase` repo, never in game-tracker.

## Goals / Non-Goals

**Goals:**

- Record per character whether the four combat abilities are maxed, and count it as a Priority gap.

**Non-Goals:**

- Per-ability levels, or an aggregate level.
- Passive Skills, the peculiarity and Life Skills.
- The breakthrough cap on ability level. No game in the tracker models that dependency.
- Fetching ability names or icons in `update-n2e-data.mjs`.

## Decisions

**A boolean flag, not levels.** The user upgrades all four abilities evenly and only needs to know
whether they are done. A flag matches AE `skillsMaxed` and N2E `modulesConfigured`. Rejected: four
level columns (more card space and controls for no extra decision value), and one aggregate level
1–10 (implies a cap model the user doesn't want tracked).

**Name: `abilitiesMaxed` / `abilities_maxed`.** "Abilities" is the in-game term and the agreed
`CONTEXT.md` term. N2E specs and UI never call them "skills". "Maxed" matches AE's `skillsMaxed`.

**Placement: its own section between Awakening and Arc, outside the Console.** The Console is
cartridge plus modules by definition (`CONTEXT.md`). Abilities belong to the character, not to the
Console. The section is a `ProgressSection` labelled "Abilities" holding a `ConfirmCheckbox`
labelled "Abilities Maxed", identical in form to Modules.

**Summary chip after `A x/6`, before `Modules`.** The chip row order becomes `Lv`, `A x/6`,
`Abilities ✓/✗`, `Modules ✓/✗`, matching the edit-body order (abilities before the Console).
Colour comes from `getProgressStyle(abilitiesMaxed ? 1 : 0, 0, 1)`, as for Modules.

**Gap rule and glance order.** `flagGap('abilities', 'Abilities', (c) => c.abilitiesMaxed)` goes
in `N2E_GAP_RULES` before the modules rule. The glance order becomes
`['abilities', 'modules', 'cartridgeScore']`. Abilities come first because they are the
character's own grind and the most common one left open, the same choice ZZZ and P5X make
(skills first). An ability is raised by grinding, not by duplicates, so the rule meets the
"no dupe-gated rank" and "glance orders hold only grindable ladders" requirements.

## Risks / Trade-offs

- [Summary chip row gets wider] → a fourth chip may wrap at narrow card widths and break the
  N2E summary height budget. Check at a narrow card width during manual verification. If it wraps,
  shorten the label to `Abil` and record the label in the spec.
- [App deployed before the column exists] → the select fails for every N2E load. Apply the
  `jonzone-supabase` migration first, and merge the app change only after it is live.
- [Upstream adds a fifth combat ability] → the flag still reads "all combat abilities maxed". Only
  the `CONTEXT.md` list of four would need updating.

## Migration Plan

1. In `jonzone-supabase`, add `YYYYMMDD000000_game_add_n2e_abilities_maxed.sql`:
   `ALTER TABLE n2e_tracked_characters ADD COLUMN abilities_maxed BOOLEAN NOT NULL DEFAULT false;`
   No RPC changes, so the `postgres:16` container check is not needed. That repo's CI replays the
   history.
2. Apply it to the shared Supabase project.
3. Merge the game-tracker change.

Rollback: revert the app change. The column can stay, since it is ignored when unread. Drop it in a
later migration if needed.
