# Proposal

## Why

The two P5X rare-item gates are shown as stand-in emoji:

- `🌹` for the skill gate. The in-game item is **Everlasting Incense**, whose icon is a golden rose.
- `💎` for the Mindscape gate. The in-game item is the **Venus Gem**, a purple star orb in a gold ring.

The game's own item art is available from Lufelnet's material calculator. Lufelnet is the source the P5X update script already reads, and it is proven reachable from GitHub runners. Using the real icons makes each gate read as the item the player is actually waiting on.

## What Changes

- The P5X update script fetches the two item icons from Lufelnet and uploads them to ImageKit under `persona-5-phantom-x/items/`, through the shared `ensureAsset` path:
  - **Everlasting Incense:** cropped to its single bloom and made square.
  - **Venus Gem:** made square.

  A new `--reupload-items` flag forces both icons to upload again.

- Three shared components gain an optional icon. Every existing call site is unchanged.
  - **Filter chips:** a chip declared in `useRosterView` may carry an `icon`. `RosterPageLayout` renders it before the label, both in the editor chip and in the summary pill. Ghost tags, no-match copy and accessible names stay text only.
  - **`StatChip`:** gains an optional `icon`.
  - **`SegmentedButtons`:** an option gains an optional `icon`.
- P5X uses the icons in both places a gate appears:
  - **Filter chips:** `🌹 Rose-gated` becomes `[incense] Rose-gated`, and `💎 Venus-gated` becomes `[gem] Venus-gated`.
  - **Card summary chips:** `🌹 Gated` becomes `[incense] Gated`, and `💎 Gated` becomes `[gem] Gated`.
  - **Edit rows:** `Rose Lv10` becomes `[incense] Rose Lv10`, and `💎 Venus` becomes `[gem] Venus`.

  The emoji are removed from every label. Each tooltip names the in-game item, for example "waiting on Everlasting Incense".

- **Ghost tag change:** ghost tags and summary-pill text lose the emoji. For example, `no longer matches Skills · 🌹 Rose-gated` becomes `no longer matches Skills · Rose-gated`.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `p5x-thief-catalog`: the update script also maintains the two gate item icons.
- `shared-ui-components`: `StatChip` and `SegmentedButtons` accept an optional icon.
- `roster-predicate-filter`: a filter chip may declare an icon, which is shown in the editor chip and the summary pill.
- `p5x-thief-detail`: the rose-gated summary indicator, the skill edit controls, the Mindscape summary indicator, the Mindscape edit toggle, and the roster filter facets now use item icons instead of emoji.

## Impact

- **Script:** `scripts/update-p5x-data.mjs` (item icon step and flag) and `.github/workflows/update-p5x-data.yml`, if its flag list is enumerated.
- **Image helper:** `src/lib/imagekit.ts` gets a new icon URL helper.
- **Shared code:** `src/hooks/useRosterView.ts`, `src/components/RosterPageLayout.tsx`, `StatChip.tsx` and `SegmentedButtons.tsx`, plus their stories and tests, and `controls.css`, which needs a token-based icon sizing rule.
- **P5X:** `P5xPage.tsx`, `ThiefCard.tsx` and their tests, plus a small P5X constant module holding the two item asset paths and names.
- **Docs:** `CONTEXT.md` (the Mindscape entry, and the vocabulary in the Roster View entry) and the CLAUDE.md `p5x` data-sources section, which gains a note on the item icons.
- **Infrastructure:** no database, CSP or new-domain change. ImageKit is already allowed in `img-src`, and Lufelnet is used only by the build-time script.
