# Design

## Context

Every roster card shows its portrait through `GameCardShell`: an `<img class="game-card-image">` inside `.game-card-header`, with `object-fit: cover; object-position: center top` (`src/styles/card.css`). Every resolver delivers a square: `MUGSHOT_CROP` (`fo-top,ar-1-1`) for most games, `ZZZ_AGENT_CROP` for ZZZ. The header is a fixed `height: 250px`, so the share of the square that shows is header height ÷ header width.

The card sheet (`Modal variant="sheet"`, `.modal-content.is-sheet` at `width: 100%`) renders the card with `inSheet`. `GameCardShell` then adds `in-sheet` to the card root. `.card-sheet-body > .game-card` in `RosterPageLayout.css` already strips the card's border, radius, and entrance animation there.

The eye height in each delivered square, measured from the live ImageKit URLs:

| Portrait                             | Eyes at | Why                                |
| ------------------------------------ | ------- | ---------------------------------- |
| HSR Acheron (StarRailRes icon, 256²) | ~42%    | tight headshot, hair fills the top |
| AE Ardelia (256²)                    | ~55%    | tight headshot                     |
| ZZZ Zhao                             | ~45%    | large ears above the head          |
| ZZZ 1411                             | ~55%    | umbrella above the head            |
| SP Cinderella (seed crop, 360²)      | ~47%    | background above the head          |
| SP Gratia                            | ~52%    | ears and background above the head |
| R1999 headicon (480²)                | ~15%    | small full-body figure             |

The share of the square that shows:

```
grid card    ~300 x 250   ~85%
sheet        ~400 x 250   ~62%   (default)
sheet        ~400 x 200   ~50%   (HSR's leaking phone rule)
```

`src/pages/honkai-star-rail/components/CharacterCard.css` sets a bare `.game-card-header { height: 200px }` inside `@media (max-width: 480px)`. The card root has no game class, so once the HSR route has loaded, the rule applies to every game's header. Roster-modality pages render tiles, not cards, at ≤640px (`shared-compact-roster`), so at ≤480px the rule reaches only the card sheet.

## Goals / Non-Goals

**Goals:**

- Keep the face of every measured portrait in frame in the sheet, at every phone width, with one shared rule.
- Remove the HSR header-height leak.

**Non-Goals:**

- Grid card framing, which is already fine at ~85%.
- Per-game or per-character focal points, face detection, and new source art (see proposal).
- The other bare rules in the same HSR media block (`.game-card-name` font size, `.equip-slot-grid` gap). They leak in the same way but do not affect framing, so they are left for a separate leak cleanup.

## Decisions

### 1. A 4:3 aspect ratio on the in-sheet header

```css
.game-card.in-sheet .game-card-header {
  height: auto;
  aspect-ratio: 4 / 3;
}
```

The header then shows the top 75% of the square at any width. Every measured eye height (≤55%) fits, with room for the mouth and chin (≤~70%).

Alternatives:

- **1:1:** shows the whole square, but makes the header ~400px tall, nearly half a phone screen before the first edit control.
- **6:5 (~83%, matching the grid card):** the most consistent with the grid, but 33px taller than 4:3 on a 400px phone, for faces that 4:3 already fits.
- **A fixed taller height (e.g. 320px):** the visible share still changes with the phone width, which is the cause of this bug.
- **A focal point per game or per character:** ZZZ and SP face heights vary per character (above), so a per-game value cannot fit them. Per-character values would mean tuning by hand for every new release.

### 2. Where the rule lives: `src/styles/card.css`

The rule is about the card skeleton in one state (`.in-sheet`). The in-sheet remove control is already styled in `card.css` ("Card-sheet remove"), so the new rule goes beside it. Two classes (`.game-card.in-sheet .game-card-header`) outrank the bare `.game-card-header` rules in route-split game stylesheets whatever the load order, which also protects against a future leak like HSR's.

### 3. Remove HSR's 200px header rule instead of scoping it

The card root has no game class to scope the rule with, and at ≤480px the rule only ever reached the sheet. Decision 1 now owns the sheet's header size, so the rule has nothing left to do. Removing it ends the leak, and the `shared-card-base` leak-proof requirement is met without adding a game class.

### 4. Verification: Playwright, not jsdom

jsdom does not compute layout, so a unit test cannot measure the header. `tests/compact-roster.spec.ts` already injects card-sheet markup into the `/honkai-star-rail` route to test the real CSS cascade, and that route loads `CharacterCard.css`, the leaking stylesheet. A probe there asserts that the in-sheet header is 0.75× its width at 390px, and that a grid card header outside the sheet keeps 250px. The test fails before the fix (header 200px) and passes after it.

## Risks / Trade-offs

- **The sheet header grows to ~300px on a 400px phone (was 200–250px)** → the first edit control starts lower. The user has accepted this. The sheet body already scrolls (`.modal-body`), and the content's `max-height: 90vh` keeps the header from pushing the close control off screen.
- **Soft HSR art:** HSR's 256px source is drawn about 3× on a 2x screen, as before. Framing does not change this. Better source art is a separate pipeline change.
- **Hover zoom:** `.game-card:hover .game-card-image { transform: scale(1.05) }` still applies in the sheet. On touch screens this is harmless, and it was the same before.
