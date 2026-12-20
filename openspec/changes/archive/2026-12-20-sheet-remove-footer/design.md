# Design

## Context

`GameCardShell` renders a private `RemoveButton` in `.game-card-controls-top`, beside the favorite. It owns the two-step confirm: the armed state, the `REMOVE_CONFIRM_MS` timer, the press-outside disarm, and a capture-phase Escape that keeps an enclosing card sheet open. The shell already takes `inSheet` and tags the card `.in-sheet`. The edit body's collapse budget is measured from `.game-card-edit-body-inner`'s `scrollHeight`. Removing from the sheet already closes it: `useRosterView` drops `sheetId` once the id leaves the live roster. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**

- One confirm implementation serves both placements.
- The in-sheet remove control is reachable by scrolling to the end of the card, and it is never clipped by the edit-body budget.

**Non-Goals:**

- A header-less sheet or dropping the duplicated name (option B).
- Changing the grid card, the Undo toast, or restore.
- Swipe-to-dismiss.

## Decisions

**1. One `RemoveButton` with a `variant` prop (`'icon' | 'block'`).** The confirm logic stays in one place. The variant changes only the class (`.remove-btn` / `.remove-btn-block`) and the visible text. Forking a second button would duplicate the timer, outside-press, and Escape handling. Using `ConfirmCheckbox` was rejected, as in the soft-delete change: a tap-then-confirm button fits a destructive action better.

**2. Accessible names are the same for both variants.** They are `Remove {entityNoun}` / `Confirm remove {entityNoun}` as `title` and `aria-label`. Only the visible text differs: "Remove {name}" / "Remove {name}?". Tests and the spec's title contract keep one query per state. The visible name tells the user which entity they are removing. The block button is wide enough to hold it.

**3. The block control renders inside `.game-card-edit-body-inner`, after `editBody`, only when `inSheet`.** Inside the measured wrapper, the edit-body budget includes it, so it cannot clip. In the sheet the card is always in edit mode, so the control is always shown. It is the last thing in the scroll: away from the close ✕ and the done ✓, the usual bottom-sheet place for a destructive action.

**4. When `inSheet`, the header top row renders only the favorite.** The row is a flex row with `justify-content: space-between`. A single child sits at the start, which is the favorite's current position, so no layout rule changes.

**5. Styling lives in `card.css`, beside `.remove-btn`.** At rest, the block control is a full-width outline in the danger hue: border at 60% and danger text, with no fill. Armed, it takes the 25% danger fill used by `.remove-btn.is-confirming`. All values come from tokens and `color-mix`. The `transition` lists only `color`, `background-color`, and `border-color`. It does not take `.btn`. It is a self-styled button, like `.remove-btn`.

## Risks / Trade-offs

- [The control sits at the end of long edit bodies (HSR relics, P5X) and needs a scroll to reach] → Intended: removing is rare, and the close ✕ must not be near it. The confirm step still guards it.
- [The visible text grows with long names] → The block is full-width with ellipsis truncation. The accessible name does not depend on the visible text.
- [A press on the block control's own text could count as "elsewhere"] → The outside check uses `buttonRef.contains(target)`, which already covers child text nodes.
