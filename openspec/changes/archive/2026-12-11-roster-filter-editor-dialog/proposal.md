# Proposal

## Why

The roster filter block is an inline disclosure inside the page header: opening it pushes the card grid down by the height of the whole facet matrix, and its summary of what is active exists only while it is collapsed. Filtering should be an explicit, separate editing moment, and what is in effect should be readable at a glance at all times without the layout moving.

## What Changes

- **BREAKING (UI contract)**: The inline collapsible filter block is removed. The `Filters` disclosure, its `aria-expanded` matrix, and the viewport-dependent default open state (600px) go away.
- An always-visible **filter summary bar** replaces it for every game that declares filter chips: a `Filters` button (with the active count), one removable pill per active chip (facet-composed label, e.g. `Weapon · Sub-5★ ×`; bare chips show their label only), and a `Clear` action when anything is active. The bar's height does not change when the editor opens.
- A **filter editor dialog** opens from the `Filters` button. It renders the existing facet matrix (facet rows, `one` segments, exclusive dividers) over a **draft** copy of the chip state. Toggles in the dialog are batched: the roster does not change until **Apply**. The footer shows how many tracked entities the draft would match (`12 of 40 match`) and offers `Reset` (clears the draft), `Cancel`, and `Apply`. Cancel, Esc, and the backdrop discard the draft.
- Applying the draft is one projection change (one refresh-all release point), however many chips changed. Removing a summary pill or using `Clear` in the bar applies immediately.
- The pattern is uniform: single-row games (today ZZZ) also get the summary bar and dialog instead of inline chips. Games declaring no chips (HSR, AE, N2E, DGM) render neither.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `roster-predicate-filter`: the filter-row-within-toolbar requirement moves the matrix into a dialog; the collapsible-block requirement is replaced by a summary-bar requirement and a batched-editor requirement; chip-toggle scenarios now act on the draft.
- `roster-projection-stability`: the release-point requirement names applying the filter draft (not each chip toggle) as the filter projection change.

## Impact

- `src/hooks/useRosterView.ts` (+ test): add draft state and editor operations; remove disclosure state (`collapsible`, `open`, `toggleOpen`, `FILTER_BLOCK_OPEN_QUERY`); `filters` descriptor reshaped.
- `src/components/RosterPageLayout.tsx` (+ test): render summary bar; render the matrix inside a `Modal` (`bodyClassName="modal-body filter-editor-body"`).
- `src/styles/controls.css`: replace `.filter-header`/`.filter-toggle` disclosure rules with summary-bar and editor rules; matrix rules reused.
- `src/styles/ControlPatterns.stories.tsx`: filter stories updated to summary bar + dialog.
- Page tests that open the disclosure (`P5xPage.test.tsx`, `Reverse1999Page.test.tsx`, others using chips) and e2e tests touching filters.
- `CONTEXT.md` Roster View entry and the `CLAUDE.md` `controls.css` row.
- No data, service, or DB changes.
