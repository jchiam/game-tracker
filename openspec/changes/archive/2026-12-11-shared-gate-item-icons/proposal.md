## Why

ZZZ's only roster filter, the Pass-gate chip, still uses a 🐹 emoji stand-in.
P5X replaced its 🌹/💎 stand-ins with in-game item icons in
`p5x-gate-item-icons`, but that code is P5X-only: the icon processing, the
upload step, the URL helper and the icon builders all carry P5X names and
paths. A second game now needs the same thing, so the shared parts should be
pulled out once. Every later game with a rare-item gate can then add a table
and nothing else.

## What Changes

- **Shared script module** `scripts/lib/item-icons.mjs`. It holds the icon size
  (128² WebP), the crop-then-pad render, the `/assets/{game}/items/{id}.webp`
  path convention, and an `ensureItemIcons` step that warns but never throws.
  `scripts/lib/p5x-items.mjs` shrinks to the P5X item table. A new
  `scripts/lib/zzz-items.mjs` holds the ZZZ table.
- **Shared app module** `src/lib/gateItems.ts`. It holds the `GateItem` type and
  the `gateItemIconUrl`, `namedGateIcon` and `decorativeGateIcon` helpers. Each
  game's `gateItems.ts` keeps only its item table.
- `getP5xItemIconUrl` is renamed `getItemIconUrl`. The transform is unchanged
  (`tr:w-64,c-at_max`), so no P5X URL changes and no cache purge is needed.
- **One contract test** checks every game's script table against its app table.
  Adding a game adds one row to it.
- **ZZZ: Hamster Cage Pass icon.**
  - **Source:** HoYoWiki item entry 33 (256² transparent PNG on
    `act-webstatic.hoyoverse.com`, the CDN the script already downloads
    Bangboo icons from).
  - **Upload:** to `/assets/zenless-zone-zero/items/hamster-cage-pass.webp` as
    the last step of `update-zzz-data.mjs`, forced by a new `--reupload-items`
    flag.
- **ZZZ UI:**
  - **Filter chip:** `🐹 Gated` becomes `Pass-gated` with the icon. This
    changes the chip's text label, summary pill and ghost tag.
  - **Card summary chip:** `🐹 Gated` becomes `Gated` with the icon, whose alt
    text is "Hamster Cage Pass".
  - **Edit row:** the `Pass Lv12` option gains a decorative icon.
- **Docs:** CLAUDE.md gains one cross-game "Gate item icons" rule (where the
  tables live, the shared modules, the path, the flag). The P5X bullet and
  CONTEXT.md lose their P5X-only names.

## Capabilities

### New Capabilities

- `gate-item-icons`: covers how any game declares rare-item gate icons and
  renders them. It holds:
  - the shared pipeline step: the path convention, processing, the
    `--reupload-items` flag, and the rule that a failure only warns;
  - the shared app helpers and the named-versus-decorative alt-text rule;
  - the URL transform;
  - the script/app table contract test.

### Modified Capabilities

- `zzz-agent-detail`:
  - **Pass-gated roster filter:** the chip is labelled `Pass-gated` with the
    Hamster Cage Pass icon.
  - **Summary indicator:** reads `Gated` with a named icon.
  - **Skill-progress edit controls:** `Pass Lv12` carries a decorative icon.
- `zzz-data-pipeline`: the update script maintains the Hamster Cage Pass icon.

## Impact

- **Scripts:**
  - new `scripts/lib/item-icons.mjs` and `scripts/lib/zzz-items.mjs`;
  - `scripts/lib/p5x-items.mjs` slimmed;
  - its test is replaced by `item-icons.test.mjs` and a shared table contract
    test;
  - `scripts/update-p5x-data.mjs` imports the shared step;
  - `scripts/update-zzz-data.mjs` gains the step and the `items` flag.
- **App:**
  - new `src/lib/gateItems.ts` and `src/pages/zenless-zone-zero/gateItems.ts`;
  - `src/pages/persona-5-phantom-x/gateItems.ts` becomes a table only;
  - `src/lib/imagekit.ts` renames the URL helper, and its callers and
    `vi.mock('@/lib/imagekit')` factories follow;
  - `ZzzPage.tsx` and `AgentCard.tsx` with their tests;
  - `ControlPatterns.stories.tsx`.
- **ImageKit:** one new asset in `zenless_zone_zero/items`. No reupload and no
  purge of existing assets.
- **No DB change and no new dependency.** `sharp` is already used by scripts.
  The CSP already allows the ImageKit domain.
