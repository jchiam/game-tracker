# Tasks

## 1. Item icons on ImageKit

- [x] 1.1 Add the item-icon step to `scripts/update-p5x-data.mjs` (design D1–D2):
  - a fixed table for Everlasting Incense (`skill_rose.png` with a bloom crop box) and Venus Gem (`mind_skill2.png`);
  - processing with sharp `extract` (incense only), then `resize(128, 128, { fit: 'contain', background: transparent })`, then `.webp()`;
  - `ensureAsset` into `/assets/persona-5-phantom-x/items/{everlasting-incense,venus-gem}.webp`;
  - the `items` reupload flag and its usage comment;
  - on failure: warn and list in failed images, without aborting.

  Put the pure parts (table, crop box, processing function) where a unit test can reach them, following the `scripts/lib/` precedent.

  Verify:
  - unit test: a stubbed fetcher gets both sources; the incense goes through extract; the outputs are 128×128;
  - a fetch error warns and does not throw.

- [x] 1.2 Measure the bloom crop box on the real `skill_rose.png`. Verify by writing the processed incense icon to the scratchpad and viewing it: a single bloom, centred, with no stem fragment clipped awkwardly.
- [x] 1.3 Run the script locally with ImageKit credentials, or dispatch the workflow, so both icons upload. Verify: both `getP5xItemIconUrl` URLs return 200 `image/webp`, and a second run reports them skipped.

## 2. Shared icon slot

- [x] 2.1 `StatChip`: add an optional `icon: { src, alt }` that renders `<img class="stat-chip-icon">` before the label. Verify:
  - `StatChip.test.tsx` shows icon alt text and order;
  - with no icon, the output has no `<img>`;
  - the story gains an icon variant.
- [x] 2.2 `SegmentedButtons`: add an optional `icon` per option that renders `<img class="segmented-icon" alt>` before the label. Verify:
  - the test shows the icon precedes the text;
  - the accessible name is unchanged (it is the title when one is given);
  - the story gains an icon variant.
- [x] 2.3 `useRosterView` / `RosterPageLayout`: add an optional `icon` on `RosterFilterChip`, passed through the editor row descriptor and the summary pill. Render `<img class="filter-chip-icon" alt="">` before the label in both. Verify with hook and layout tests:
  - the icon appears in the editor chip and in the pill;
  - the pill's accessible name, the ghost tag and the no-match copy contain no icon text;
  - the stories update.
- [x] 2.4 Add the token-based icon sizing rule in `controls.css` (design D3). Verify: lint passes, and there are no hard-coded colour or spacing values.

## 3. P5X adoption

- [x] 3.1 Add `src/pages/persona-5-phantom-x/gateItems.ts` (design D6) and `getP5xItemIconUrl` in `src/lib/imagekit.ts` (design D2). Verify:
  - an `imagekit.test.ts` case covers the transform and the disabled fallback;
  - a test asserts `gateItems` paths match the script table's ids.
- [x] 3.2 Update `P5xPage.tsx`: the gate chips become `Rose-gated` and `Venus-gated` with item icons and the tooltips from design D5, and the facet doc comment is updated. Verify that `P5xPage.test.tsx` labels and ghost tags no longer contain emoji, and that the gate chips render their icon images.
- [x] 3.3 Update `ThiefCard.tsx`:
  - summary chips read `Gated` with the item icon, whose alt text names the item;
  - `SKILL_OPTIONS` "Rose Lv10" gets the incense icon and its title;
  - `MINDSCAPE_OPTIONS` "Venus" gets the gem icon and its title.

  Verify that `ThiefCard.test.tsx` covers chip accessible text (`Everlasting Incense Gated`, `Venus Gem Gated`), option icons, and the updated label queries.

- [x] 3.4 Check legibility in Storybook (filter editor, StatChip and SegmentedButtons icon variants, active and inactive states). Verify: both icons are recognisable at rendered size on the active accent background, and the filter editor still fits at 375px (the `roster-filter-editor` e2e passes).

## 4. Docs and integration

- [x] 4.1 Update docs:
  - `CONTEXT.md` P5X Mindscape entry: describe the gate chips with item icons instead of the emoji.
  - CLAUDE.md `p5x` Catalog Data Sources: add a bullet on the gate item icons (source, crop, `--reupload-items`, purge after reupload).
  - CLAUDE.md L3 table: mention the icon prop on `StatChip` and `SegmentedButtons`.

  Verify by reading the docs back against design D1–D6.

- [x] 4.2 Run `npm run format:check && npm run lint && npm test && npm run build && npm run test:e2e` and `npx openspec validate --all`. Verify: everything passes, and no `🌹` or `💎` remains in `src/` (a node scan).
