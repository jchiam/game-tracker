## 1. Shell

- [x] 1.1 Give `RemoveButton` in `src/components/GameCardShell.tsx` a `variant` prop (`'icon' | 'block'`) and a `name` prop. The block variant uses class `remove-btn-block` and reads "Remove {name}" / "Remove {name}?". Both variants keep `title`/`aria-label` `Remove {entityNoun}` / `Confirm remove {entityNoun}` and the shared confirm logic.
- [x] 1.2 When `inSheet`, render no remove control in `.game-card-controls-top`, and render the block variant inside `.game-card-edit-body-inner` after `editBody`. Outside the sheet, keep the header icon variant and render no block control.

## 2. Styles

- [x] 2.1 Add `.remove-btn-block` rules to `src/styles/card.css` beside `.remove-btn`: full width, danger outline at rest (60% border, danger text), 25% danger fill when `.is-confirming`, ellipsis truncation, and a transition listing only `color`, `background-color`, `border-color`. Tokens only.

## 3. Tests

- [x] 3.1 Update the in-sheet cases in `src/components/GameCardShell.test.tsx`: no header remove in the sheet; the block control reads "Remove {name}", arms to "Remove {name}?" with the confirm name, and removes on a second press; Escape disarms it and the sheet stays open. Add a grid case: no block control.
- [x] 3.2 Check `src/components/RosterPageLayout.test.tsx` "closes the sheet and drops the tile when the entity is removed from it". Its harness renders a stub card, not `GameCardShell`, so it needs no change and still passes.

## 4. Storybook and docs

- [x] 4.1 Update the `GameCardShell` `InSheet` story to show the bottom control, and add an armed in-sheet story. Add the block variant to the remove pattern in `src/styles/CardPatterns.stories.tsx`.
- [x] 4.2 Note the block variant in `src/styles/components.md` where `.remove-btn` is documented.

## 5. Verify

- [x] 5.1 Run `npm run lint`, `npm run format:check`, `npm test`, and `npx openspec validate --all`.
- [x] 5.2 Check the sheet at phone width in the running app: the close ✕ is the only ✕, the bottom control arms and removes, and the Undo toast restores the entity.
