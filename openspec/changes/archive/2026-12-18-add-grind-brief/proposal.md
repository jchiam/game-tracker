# Proposal

## Why

The Priority view is the complete build todo list, but it sits behind a third tab and lists every unfinished party member with every open gap, including ones that cannot be worked on today (no equipment owned, a rung waiting on a rare item). Opening a game to decide what to spend today's stamina on means switching tabs and reading past rows that are not actionable. The landing view (Roster) shows no priority signal at all.

## What Changes

- Add a **Grind Brief** to the Roster view of every roster-modality game: a short strip above the roster cards naming the top three entities to work on next, each with only the gaps that can be farmed.
- Give every open gap a **Gap Kind**: `finite` (closes with a bounded amount of farming: levels, traces, skills), `rng` (equipment score, farmable but open-ended), or `blocked` (cannot be farmed: nothing equipped, or a rung behind a Gate Item).
- The brief skips blocked gaps, and skips an entity whose open gaps are all blocked.
- The brief has its own ordering: Priority Tier first, then entities with at least one finite gap before entities with only rng gaps, then farmable-gap count ascending, favorites, name.
- Activating a brief row opens the entity in the roster exactly as a Priority row does. A link on the strip switches to the Priority view.
- The brief is hidden while a roster search or filter is active, and whenever it would have no rows. It never renders an empty box.
- The Priority view itself is unchanged: same rows, same order, same chips.

Working label for the strip heading is "Grind Next" (open question in the design).

## Capabilities

### New Capabilities

- `shared-grind-brief`: The landing-view brief for roster-modality games: which entities it lists, how many, their order, the chips shown, where and when it appears, and what activating a row does.

### Modified Capabilities

- `shared-build-priority`: Gap rules additionally classify each open gap with a Gap Kind (finite / rng / blocked). The Priority view's listing, ordering, and row content do not change.

## Impact

- `src/utils/buildPriority.ts`: `GapRule` gains an optional per-entity kind; `PriorityGap` carries the resolved kind; a second pure derivation produces the brief rows. Helper defaults set most kinds.
- `src/pages/{game}/priorityGaps.ts` (all eight games): "nothing equipped" rules move to a blocked-kind helper. Gate-item rungs and score rules need no edit.
- `src/components/priority/`: new shared `GrindBrief` component, CSS, tests, and story.
- `src/components/RosterPageLayout.tsx`: one optional slot above the roster grid, with the hide-on-search/filter rule.
- The eight roster-modality page files: pass the brief into the new slot.
- `CONTEXT.md`: new terms Grind Brief and Gap Kind; `CLAUDE.md` L3 component table.
- No database, service, hook, or migration change. Nothing is stored.
