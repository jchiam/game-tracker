# Design

## Context

See `proposal.md` for motivation. The constraints that shape the approach:

- Every roster-modality page already calls its `useParties(session)` hook and its roster hook, so parties and tracked entities are both in page state. All eight `PartyViewConfig`s set `supportsTier: true`; `Party.tier` is `'S+' | 'S' | 'A' | 'B' | null`.
- No character tier exists anywhere (catalogs, tracked rows, update scripts). Party tier is the only expression of intent.
- `RosterPageLayout` and `useRosterView` model the view switch as `'roster' | 'second'`. The second slot is taken by Lineups (roster modality) or Completion (collection modality).
- "How built" data is uneven across games: five games have an equipment score (HSR, N2E, P5X, ZZZ, CZN), three have only levels and flags (R1999, AE, SP). Level caps differ per game and, for P5X, per entity (`p5xLevelCap`).
- The repo's pattern for cross-game UI is one shared module plus a thin per-game config adapter (`PartiesView`, `AddEntityModal`, `createEquipmentScore`).

## Goals / Non-Goals

**Goals:**

- One shared derivation and one shared view; games contribute data only.
- Zero persistence: no schema, RPC, service, or hook-state change.
- Gap rules read as a table a person can audit against the game.

**Non-Goals:**

- Weighting gaps by size or cost. A gap is open or closed; Lv 1 and Lv 79 are both one gap.
- Estimating materials, stamina, or time.
- Editing from the Priority view.
- Ranking entities that are in no party.

## Decisions

### D1. Tier comes from party tier, derived at render

`priorityTier(entity) = best tier over parties containing the entity`, with rank `S+ 0, S 1, A 2, B 3, null 4`. Computed in a pure function from `parties` and the tracked array; nothing is stored.

Alternatives considered:

- **User-assigned tier per tracked entity**: one new column in eight tables plus a control on every card, to capture intent the user already records on parties.
- **Fetched meta tier lists**: no reachable source for several games (Prydwen answers scripts with a bot challenge), tiers differ per game mode, and they describe the meta, not this account.

Consequence: an entity outside every party is invisible to the view. Accepted — the view is "things I declared intent for".

### D2. Gap rules are per-game data, evaluated by a shared core

```ts
interface GapRule<TEntity> {
  id: string; // stable key, React key
  isOpen: (entity: TEntity) => boolean;
  label: (entity: TEntity) => string; // current value, e.g. "Lv 70/80"
  icon?: (entity: TEntity) => InlineIcon | undefined; // gate item icon while at an item-gated rung
}
```

Each game exports an ordered `GapRule[]` from `src/pages/{game}/priorityGaps.ts`. The shared core (`src/utils/buildPriority.ts`) takes `(parties, tracked, rules)` and returns grouped, ordered rows. It knows nothing about any game.

Rules reuse what the game already defines rather than restating it: level caps and rung maxima come from the constants the card's sliders and `SegmentedButtons` use, the P5X cap from `p5xLevelCap`, score and grade from the game's existing scorer and `getScoreGrade`, gate icons from `src/lib/gateItems.ts`.

Cards that held their caps as literals now read them from a per-game limits module (`src/hooks/{game}/*Limits.ts`, the pattern SP and CZN already had), shared by the hook clamps, the card controls, and the rules.

Two rules close below the game's absolute maximum, each through its own named constant:

- CZN level closes at the base cap of 60 (`CZN_BASE_LEVEL_CAP`), not 62. The last two levels come from Unconscious Awakening, which is not tracked per combatant.
- R1999 resonance closes at 10 (`R1999_RESONANCE_TARGET`), the recommended stop where the grid is complete, not the maximum of 15.

Alternative considered: reuse the card's summary chips as the gap display. Rejected — summary chips show state, not what is unfinished, and they include dupe ranks.

### D3. "Equipped" and "level" gaps are mutually exclusive per item

When nothing is equipped, only the "equipped" rule is open; the item's level rule returns closed. Otherwise an empty slot would count as two or three gaps and distort the fewest-gaps ordering.

### D4. Dupe-gated ranks are excluded, for entity and equipment alike

The user's rule covers character dupes explicitly. Equipment dupes (superimposition, phase, forge, rank) are excluded for the same reason: they cannot be ground. Two classifications rest on an assumption about the game and are easy to flip, since each is one rule: N2E `arcTier` and R1999 `psychubeAmplification` are treated as dupe-gated.

### D5. Item-gated rungs count as gaps

P5X skill and mindscape rungs behind Everlasting Incense / Venus Gem, and the ZZZ skill rung behind Hamster Cage Passes, are real todos, so they stay open. Their chips carry the existing gate icon so the row shows the gap is not farmable today.

### D6. Score gap closes only at the top grade

Deferred decision from exploration: which grade counts as finished. Until decided, the score rule is "open while `getScoreGrade(score)` is below S". A negative score sentinel (no build preferences) is closed: there is nothing to measure.

Consequence: entities in the five score games rarely leave the list. The threshold lives in one rule per game, so changing it is a one-line edit per game or one shared constant.

### D7. Ordering

Tier rank, then open-gap count ascending (closest to done first), then `isFavorited` first, then name. Rank numbers run continuously across tier groups.

Alternative considered: most gaps first. Rejected for the daily-grind use: the top of a tier should be the cheapest finish.

### D8. Third view on the shared layout

`useRosterView`'s view type widens to `'roster' | 'second' | 'third'`. `RosterPageLayout` gains optional `thirdView` and `thirdViewLabel`; the third tab renders only when both are present, so Digimon is untouched. `view` is already part of the hook's projection key, so leaving and re-entering the roster view keeps refreshing all bases with no new code.

Alternatives considered:

- **Generic N-view array**: more churn in eight pages and the layout stories for no present need.
- **Panel above the roster grid**: competes with the filter bar and puts a todo list where cards are edited.

### D9. Row activation reuses search

Activating a row calls the view hook's `openEntity(entity)`: it switches to the roster view, sets the search term to the entity's name, and records the entity id as the auto-edit target. No DOM anchors and no scroll management.

The page passes `projection.shouldAutoEdit(id)` to each card as `autoEdit`; `GameCardShell` waits `AUTO_EDIT_DELAY_MS` (500 ms) in the collapsed state and then sets its own edit state, so the card expands with the normal collapse transition. The shell keys the timer on the flag turning true, so a manual collapse afterwards is not undone. The hook drops the target when the user edits the search or leaves the roster view, so a card remounted later (view re-entry) does not reopen. Only the card whose id matches expands; other fuzzy-search matches stay collapsed.

Alternative considered: scroll to the card by a `data-entity-id` anchor. Rejected for v1 — it needs a new attribute on `GameCardShell` and cannot reach a card hidden by search or filter chips.

### D10. Shared view component

`src/components/priority/PriorityView.tsx` with `PriorityView.css`, composed from existing parts: `StatChip` for gap chips, the party tier badge classes from `party.css` for group headings, `LoadingState` / `ErrorState` / `AuthGate` / `.empty-state` for the state ladder. Per-game input is a small config: the gap rules, a face-image resolver (the one the game's `PartyViewConfig` already has), and the game's party nouns (the lowercase plural and the party tab's label, both used by the no-parties empty state). Rows are `<button>` elements so keyboard activation is native.

## Risks / Trade-offs

- [Score games keep long lists because S is the only exit] → D6 is isolated; revisit the threshold once the view is in use.
- [Gap count is coarse: one chip for any distance from the cap] → chip labels show the current value so the user can judge; weighting is a non-goal.
- [Row activation can land on a roster where an active filter chip hides the card] → search is set but chips are not cleared; the roster's existing no-match message names the active filters. Clearing chips on jump is a possible follow-up.
- [Search by name can match several cards] → fuzzy search ranks the exact name first; acceptable.
- [A misclassified rank (dupe vs grindable) shows a gap that cannot be closed, or hides a real one] → each classification is one rule in one per-game file; D4 lists the two assumed ones.
- [Eight gap-rule files drift from card caps] → rules import the card's constants instead of restating numbers; per-game tests pin "maxed entity has zero gaps".

## Open Questions

- Which score grade should close the score gap (S, or A and above)? Safe to answer later: one rule per game.
