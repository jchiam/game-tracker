# Proposal

## Why

In the compact roster's card sheet, the card's remove ✕ sits in the same top-right column as the sheet's close ✕, about 60px below it. A tap meant to close the sheet lands on remove. `soft-delete-roster-entities` made that mis-tap safe (two-step confirm, Undo toast, restore). The two identical glyphs still sit together, so a user who means "close" keeps arming "remove". This change finishes option A from that exploration: remove leaves the sheet's exits.

## What Changes

- In the card sheet only, the card header shows no remove control. Favorite stays in the header's top row.
- In the card sheet, a full-width, danger-styled remove control sits at the end of the card's edit body and reads "Remove {name}". The close ✕ is then the only ✕ in the sheet.
- The bottom control keeps the shared two-step confirm: the first activation arms it, and the armed control reads "Remove {name}?". Press elsewhere, Escape (the sheet stays open), or about three seconds disarm it. A second activation removes the entity, the sheet closes, and the Undo toast appears as it does today.
- Grid cards (desktop and the non-compact layout) are unchanged: remove stays the header ✕ with its "Remove?" confirm.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-compact-roster`: "Card sheet holds the full card in edit mode" places the card's remove control at the end of the edit body, away from the sheet's close control.
- `shared-ui-components`: "GameCardShell confirms remove with a second activation" defines the in-sheet variant's resting and armed text. The "Confirm in the card sheet" scenario now targets the bottom control.

## Impact

- `src/components/GameCardShell.tsx`: the remove button gains a block variant. The shell renders the header variant only outside the sheet and the block variant at the end of the edit body inside it.
- `src/styles/card.css`: block-variant remove rules (danger fill and border from tokens), next to the existing `.remove-btn` rules.
- Tests: `GameCardShell.test.tsx` in-sheet cases and `RosterPageLayout.test.tsx` "closes the sheet … removed from it". Per-game card tests render outside the sheet and are unaffected.
- Storybook: the `GameCardShell` `InSheet` story shows the bottom remove control, and an armed variant is added. The `CardPatterns` remove pattern gains the block variant.
- No data, service, hook, or migration changes.
