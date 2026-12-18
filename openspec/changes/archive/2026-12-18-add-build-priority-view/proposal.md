# Proposal

## Why

The tracker records how built every character is and which teams matter (party tier), but nothing joins the two. Answering "who should I grind for today" means scanning the Lineups view for high-tier parties, then hunting each member's card in the Roster view to see what is unfinished. The intent is already in the data; the app should turn it into an ordered todo list.

## What Changes

- Add a **Priority** view to every roster-modality game page (HSR, ZZZ, R1999, P5X, AE, N2E, CZN, SP), shown as a third tab beside Roster and Lineups. Digimon (collection modality) does not get it.
- Derive each tracked entity's **priority tier** from party tier: the best tier of any party the entity is a member of, ordered `S+ > S > A > B > untiered`. An entity in no party is not listed.
- Introduce **gap rules**: each game declares, as data, the investment fields that count as unfinished work (level, skills, equipment equipped, equipment level, equipment score, …). An entity's open gaps are the rules it has not yet satisfied.
- Dupe-gated ranks never count as gaps, for the character (Eidolon-style ranks: portrait, mindscape, ego, psyche, awareness, awakening) and for its equipment (superimposition, phase, forge, rank, amplification).
- List only entities with at least one open gap, grouped by priority tier, and inside a tier ordered by fewest open gaps first. A finished entity (zero open gaps) is not shown.
- Each row is read-only: portrait, name, one chip per open gap showing the current value, and the parties that gave the tier. Activating a row opens that entity in the Roster view, where its card is shown collapsed and then expands into edit mode on its own. No edits happen in the Priority view.
- Extend the shared roster page layout and view-state hook with an optional third view slot.
- No database, service, or migration change: the view is derived entirely from the parties and roster the page already loads.

Deferred, out of this change:

- The equipment-score grade that counts as finished. In this change the score gap is open while the grade is below the top grade (S).
- A cross-game priority dashboard.
- Any user-assigned or externally fetched character tier.

## Capabilities

### New Capabilities

- `shared-build-priority`: the Priority view for roster-modality games — priority-tier derivation from party tier, the gap-rule model and the per-game gap sets, exclusion of dupe-gated ranks, list membership and ordering, the row content, and the view's loading, error, and empty states.

### Modified Capabilities

- `shared-card-collapse`: a roster card can be asked to open edit mode by itself, after first showing its collapsed state.
- `shared-roster`: the roster page layout and the shared view-state hook gain an optional third view, rendered and switched alongside the roster and second views; the hook also gains an operation that opens one entity in the roster and marks its card to open edit mode by itself.

## Impact

- **New shared code**: a pure derivation module (party tier → priority tier, gap evaluation, ordering), a shared `PriorityView` component with its stylesheet and Storybook story.
- **Changed shared code**: `src/components/RosterPageLayout.tsx` (third view), `src/hooks/useRosterView.ts` (third view, open-entity operation), and `src/components/GameCardShell.tsx` (open edit mode on request), with their tests and stories.
- **Per game (8 pages)**: one gap-rule declaration file, the page wiring that passes the Priority view to the layout, and the roster card passing the open-edit request to the shell.
- **Per-game limits modules**: level and rung caps that six games' cards and hooks held as literals move to `src/hooks/{game}/*Limits.ts` (new for HSR, ZZZ, R1999, P5X, AE, N2E; one constant added for CZN), so cards, hook clamps, and gap rules read one value. No behaviour change.
- **Docs**: `CONTEXT.md` glossary (Build Priority, Priority Tier, Gap Rule) and the shared-component table in `CLAUDE.md`.
- **No impact**: Supabase schema and RPCs, the service layer, update scripts, generated catalogs, Digimon.
