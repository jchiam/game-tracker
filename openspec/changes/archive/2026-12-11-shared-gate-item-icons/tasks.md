## 1. Shared script module

- [x] 1.1 Create `scripts/lib/item-icons.mjs`. Move `ITEM_ICON_SIZE` and `renderItemIcon` from `p5x-items.mjs`. Add `itemIconPath(game, id)` and `ensureItemIcons({ game, items, ensureAsset, download, reupload })`, which returns `{ uploaded, failed }` and never throws.
- [x] 1.2 Slim `scripts/lib/p5x-items.mjs` to `GAME` plus `GATE_ITEMS`, with the Lufelnet sources and the incense crop unchanged.
- [x] 1.3 Point `scripts/update-p5x-data.mjs` at `ensureItemIcons`. Keep it as the last step, keep the `--reupload-items` behaviour, and keep the log lines.
- [x] 1.4 Move the render and upload tests to `scripts/lib/item-icons.test.mjs` with synthetic items. Delete `p5x-items.test.mjs`, or reduce it to a check of the table's shape.

## 2. Shared app module

- [x] 2.1 In `src/lib/imagekit.ts`, rename `getP5xItemIconUrl` to `getItemIconUrl` with the same transform, and update `imagekit.test.ts`.
- [x] 2.2 Create `src/lib/gateItems.ts` holding `GateItem`, `gateItemIconUrl`, `namedGateIcon` and `decorativeGateIcon`, plus `src/lib/gateItems.test.ts`.
- [x] 2.3 Reduce `src/pages/persona-5-phantom-x/gateItems.ts` to its table (`satisfies Record<string, GateItem>`). Update the imports in `P5xPage.tsx` and `ThiefCard.tsx`. Drop or slim the per-game `gateItems.test.ts`.
- [x] 2.4 Update every `vi.mock('@/lib/imagekit')` factory and every story that names `getP5xItemIconUrl`. Grep `src/` for the name and expect zero hits afterwards.

## 3. Contract test

- [x] 3.1 Add `scripts/lib/gate-items.contract.test.mjs` with one row per game (P5X, ZZZ). It checks that each app entry's `name` and `imageUrl` equal the script entry's `name` and `itemIconPath(GAME, id)`.

## 4. ZZZ icon pipeline

- [x] 4.1 Create `scripts/lib/zzz-items.mjs` with `GAME = 'zenless-zone-zero'` and a `hamster-cage-pass` entry holding the HoYoWiki entry 33 `icon_url`, with no crop.
- [x] 4.2 In `scripts/update-zzz-data.mjs`:
  - add `'items'` to `parseReuploadFlags`;
  - add `reuploadItems`, set by `--reupload-items` or `--reupload-all`;
  - run `ensureItemIcons` as the last step of `main()`, with the same "must stay last" comment and the same warn line used by P5X;
  - document the flag in the header comment.
- [x] 4.3 Run `node scripts/update-zzz-data.mjs` locally. Confirm the icon is uploaded, a second run skips it, and the CDN URL from `getItemIconUrl` serves a 64² WebP.

## 5. ZZZ UI

- [x] 5.1 Create `src/pages/zenless-zone-zero/gateItems.ts` with `GATE_ITEMS.hamsterCagePass`.
- [x] 5.2 In `ZzzPage.tsx` `FILTER_CHIPS`, change the label to `'Pass-gated'` and add `icon: gateItemIconUrl(GATE_ITEMS.hamsterCagePass)`.
- [x] 5.3 In `AgentCard.tsx`, the summary chip shows `'Gated'` with `namedGateIcon(...)`. `SKILL_OPTIONS` `Pass Lv12` gains a decorative icon and the title `'Pass Lv12 — Hamster Cage Pass'`. Remove the 🐹 from the comment on `SKILL_OPTIONS` if there is one.
- [x] 5.4 Update `ZzzPage.test.tsx`:
  - chip and pill label `Pass-gated`;
  - remove-pill name `Remove filter Pass-gated`;
  - ghost tag `no longer matches Pass-gated`;
  - an icon present in the editor and the pill;
  - an imagekit mock that exports `getItemIconUrl`.
- [x] 5.5 Update `AgentCard.test.tsx`: the `Gated` text plus `getByAltText('Hamster Cage Pass')`, and the decorative image and title on the `Pass Lv12` button.
- [x] 5.6 Update the `ControlPatterns.stories.tsx` filter-chip examples (`🐹 Gated`) to use an icon chip or a neutral label.

## 6. Docs and specs

- [x] 6.1 In `CLAUDE.md`, add a cross-game "Gate item icons" rule. It covers the two tables, `scripts/lib/item-icons.mjs`, `src/lib/gateItems.ts`, the `/assets/{game}/items/{id}.webp` path, `--reupload-items`, the contract test, and named versus decorative alt text. Shorten the P5X bullet to its sources, and add a ZZZ line for the HoYoWiki source.
- [x] 6.2 In `CONTEXT.md`, update the P5X Mindscape entry's `gateItems.ts` reference, change the ZZZ row's 🐹 wording to "Pass-gated", and add or extend a "Gate Item" term.
- [x] 6.3 At sync, hand-fix the stale examples that the deltas don't cover:
  - the `zzz-agent-detail` Purpose line, `🐹 Pass-gated` → `Pass-gated`;
  - `roster-predicate-filter` "Ghost tag for a bare chip is unchanged" and "Pills use facet-composed labels", `🐹 Gated` → `Pass-gated`.

## 7. Verify

- [x] 7.1 Run `npm run format:check`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` and `npx openspec validate --all`.
- [x] 7.2 Screenshot the ZZZ filter editor, a summary pill and a Pass-gated card at 375px and 1280px to check the icon reads at chip size.
