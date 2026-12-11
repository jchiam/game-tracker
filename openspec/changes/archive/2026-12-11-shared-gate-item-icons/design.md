## Context

`p5x-gate-item-icons` (PR #136) added in-game icons for P5X's two rare-item
gates. Its code is P5X-only:

```
scripts/lib/p5x-items.mjs        table + ITEM_ICON_SIZE + itemIconPath + renderItemIcon + ensureGateItemIcons
scripts/lib/p5x-items.test.mjs   render/upload tests + script↔app table check
src/lib/imagekit.ts              getP5xItemIconUrl (tr:w-64,c-at_max)
src/pages/persona-5-phantom-x/gateItems.ts   table + gateItemIconUrl/namedGateIcon/decorativeGateIcon
```

The shared UI is already generic: `InlineIcon`, the `icon` props on
`StatChip` and `SegmentedButtons`, `RosterFilterChip.icon`, and the
`.stat-chip-icon` / `.segmented-icon` / `.filter-chip-icon` CSS rule. ZZZ is the
second game with a rare-item gate: Hamster Cage Pass, which gates skills
Lv11 → Lv12. It is today a 🐹 emoji on one filter chip and one card chip.

## Goals / Non-Goals

**Goals:**

- Adding a gate item to any game means editing two tables, adding a row to the
  contract test, and wiring the icon where it shows. No new rendering, upload,
  URL or icon-builder code.
- ZZZ shows the in-game Hamster Cage Pass icon wherever the Pass gate appears.
- P5X behaviour, asset paths and URLs stay unchanged.

**Non-Goals:**

- Gate item icons for other games (HSR, R1999, N2E, AE, CZN). None of them
  tracks a rare-item gate today.
- Resolving item sources dynamically (wiki search at run time).
- Changing the chip CSS or the shared `icon` props.

## Decisions

### 1. Split layout: shared logic plus per-game tables

```
scripts/lib/item-icons.mjs     ITEM_ICON_SIZE, itemIconPath(game, id), renderItemIcon, ensureItemIcons
scripts/lib/p5x-items.mjs      export const GAME = 'persona-5-phantom-x'; export const GATE_ITEMS = [...]
scripts/lib/zzz-items.mjs      export const GAME = 'zenless-zone-zero';   export const GATE_ITEMS = [...]
src/lib/gateItems.ts           GateItem, gateItemIconUrl, namedGateIcon, decorativeGateIcon
src/pages/{game}/gateItems.ts  export const GATE_ITEMS = { ... } satisfies Record<string, GateItem>
```

`ensureItemIcons({ game, items, ensureAsset, download, reupload })` replaces
`ensureGateItemIcons`.

The tables stay per game because sources are game knowledge: Lufelnet for P5X,
HoYoWiki for ZZZ, each with a different crop. This follows the repo's
pattern: plumbing lives once, game knowledge lives with the game.

**Alternative considered:** one cross-game table in `item-icons.mjs`. Rejected:
it would mix sources and make every game's script import every other game's
items.

**Alternative considered:** folding the step into `pipeline.mjs`. Rejected:
`pipeline.mjs` does not import `sharp`. A separate module keeps image
processing out of scripts that never use it.

### 2. One contract test for all games

`scripts/lib/gate-items.contract.test.mjs` lists pairs of
`{ game, scriptTable, appTable }` and checks names and paths for each. It
replaces the cross-check in `p5x-items.test.mjs`. The render and upload tests
move to `item-icons.test.mjs` and use synthetic items.

A test imports app modules (`@/pages/...`) from the script side, because the
reverse import hit TS7016 last time. Adding a game adds one row.

### 3. Rename `getP5xItemIconUrl` to `getItemIconUrl`

The transform and path mapping are unchanged, so every P5X URL is
byte-identical and no purge is needed. Only `src/lib/gateItems.ts` calls it.
The `vi.mock('@/lib/imagekit')` factories in tests export the new name.

### 4. ZZZ source: fixed HoYoWiki URL

HoYoWiki entry 33's `icon_url` is a 256² transparent PNG on
`act-webstatic.hoyoverse.com`. The ZZZ script already downloads Bangboo icons
from that host, so a GitHub runner can reach it. Fandom's copy
(`Item_Hamster_Cage_Pass.png`) is behind a Cloudflare challenge on
`static.wikia.nocookie.net` and is not used.

The URL is hardcoded in the table, the same way P5X hardcodes its Lufelnet
URLs. An upload is skipped once the asset exists, so a later change to the
URL can only break `--reupload-items`, and that only warns.

**Alternative considered:** resolving the URL through the wiki `search`
endpoint each run. Rejected: it adds an API dependency to save an edit that
may never be needed.

### 5. ZZZ labels and alt text, following P5X

| surface                               | text                               | icon alt              |
| ------------------------------------- | ---------------------------------- | --------------------- |
| filter chip / pill / ghost tag        | `Pass-gated`                       | decorative (URL only) |
| card summary chip (`skillProgress` 1) | `Gated`                            | `Hamster Cage Pass`   |
| skills edit option                    | `Pass Lv12` (title adds item name) | `''`                  |
| skills section value readout          | `Pass-gated` (unchanged)           | none                  |

## Risks / Trade-offs

- **[Risk] HoYoWiki re-hosts the icon under a new hash.** Mitigation: the
  ImageKit copy persists. Only a forced reupload fails, and it warns and names
  the item. Fix by updating the URL in `zzz-items.mjs`.
- **[Risk] A mock factory misses `getItemIconUrl` and tests break.**
  Mitigation: tasks list every mock site found by grep.
- **[Trade-off] Generic spec examples in `roster-predicate-filter` still say
  "🐹 Gated".** They are illustrative, not ZZZ behaviour. They get a hand fix
  at sync, along with the `zzz-agent-detail` Purpose line, rather than a full
  MODIFIED copy of the large "Chip facets" requirement.

## Migration Plan

1. Merge the code.
2. The next ZZZ update run, weekly or by manual dispatch, uploads the icon.
3. Until then, the app requests a missing ImageKit asset and the icon shows
   broken.

To avoid step 3, run `node scripts/update-zzz-data.mjs` locally before merge,
as done for P5X. There is no DB change, and rollback is a revert.
