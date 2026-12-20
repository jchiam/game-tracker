# Proposal

## Why

In the phone card sheet, the header portrait of many characters shows only hair and forehead: every HSR character, every AE operator, and some ZZZ agents (Zhao) and Silver Palace characters. The sheet stretches the card header to the full phone width but keeps a fixed height (250px, or 200px under HSR's leaking phone rule), so it shows only the top 50–62% of the square portrait. The grid card shows about 85% of it. Portraits whose eyes sit at or below the middle of the square lose the face. Reverse: 1999 is unaffected only because its art places the head in the top quarter.

## What Changes

- The card sheet's header derives its height from its width (a fixed aspect ratio) instead of a fixed pixel height, so the sheet shows the same top portion of the square portrait at every phone width. The target is the top 75% (4:3), which keeps the eyes and chin of every measured portrait in frame.
- HSR's bare `@media (max-width: 480px) .game-card-header { height: 200px }` rule is removed or scoped to HSR cards. As written it shrinks every game's card header once the HSR stylesheet has loaded, which the `shared-card-base` leak-proof requirement already forbids.
- The grid card's header is unchanged.

Non-goals:

- Per-game or per-character focal points: ZZZ and Silver Palace face heights vary per character, so a single per-game value cannot fit them.
- Face-detection crops (`fo-face`): already rejected for stylized ZZZ and SP art (see `src/lib/imagekit.ts`).
- New or higher-resolution source art (for example, HSR's 256px icons look soft when enlarged in the sheet). That is a separate pipeline change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-compact-roster`: the card sheet requirement gains a framing rule. The sheet's card header keeps a fixed aspect ratio, so the visible share of the portrait does not depend on the viewport width.

## Impact

- `src/styles/card.css` or `src/components/RosterPageLayout.css`: one shared rule on the in-sheet card header (`.game-card.in-sheet .game-card-header`).
- `src/pages/honkai-star-rail/components/CharacterCard.css`: the leaking phone header-height rule.
- The card sheet header grows from 200–250px to about 300px on a 400px-wide phone, so the edit body starts lower in the sheet.
- All roster-modality games' sheets change together. Collection-modality trackers (Digimon) never open the sheet and are unaffected.
- Storybook: the card patterns or sheet story documents the in-sheet header.
