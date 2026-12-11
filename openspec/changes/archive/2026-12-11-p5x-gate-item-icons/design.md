# Design

## Context

The two rare-item gates on P5X Thieves are drawn as emoji:

- **Skills:** `skillProgress === 1`, drawn `🌹`.
- **Mindscape:** `mindscapeProgress === 2`, drawn `💎`.

The emoji live as text in five places, all in `P5xPage.tsx` (filter chips) and `ThiefCard.tsx` (the summary `StatChip`s and the `SegmentedButtons` options):

- the filter chip labels `🌹 Rose-gated` and `💎 Venus-gated`;
- the summary chips `🌹 Gated` and `💎 Gated`;
- the Mindscape option `💎 Venus`.

Filter chip labels also feed the summary pill (`{facet} · {label}`), the held-card ghost tag and the no-match copy. All three are composed as text by `useRosterView`.

The game's own icons are on Lufelnet's material calculator (`/apps/material-calc/img/`). The English names were read as text from `/apps/material-calc/data/material_info.js`:

| key          | EN name             | file              | source size | content                        |
| ------------ | ------------------- | ----------------- | ----------- | ------------------------------ |
| `skill_rose` | Everlasting Incense | `skill_rose.png`  | 322×153     | two golden roses on one stem   |
| `md_skill2`  | Venus Gem           | `mind_skill2.png` | 156×163     | purple star orb in a gold ring |

`md_skill1` (Stardust Gem, `mind_skill1.png`) is a blue orb that looks similar. It is the common material, so don't use it.

## Goals / Non-Goals

**Goals:**

- The real item art appears wherever a gate is shown: filter chip, summary pill, card summary chip, and edit row.
- Shared components gain an icon slot that is opt-in and changes nothing for existing call sites.
- Composed text (ghost tags, no-match copy, pill labels, accessible names) stays plain text.

**Non-Goals:**

- Tracking item inventory or counts.
- Other games' gates, such as the ZZZ 🐹 Pass gate. The slot is ready for them but they are not adopted here.
- Icons for ordinary chips.

## Decisions

### D1. Icons are fetched by the update script, not committed

- `update-p5x-data.mjs` gains an item-icon step: a fixed two-entry table of `{ id, name, source, crop? }`. Each entry goes through `ensureAsset` into `/assets/persona-5-phantom-x/items/{id}.webp`.
- A new `--reupload-items` flag joins `parseReuploadFlags(['thieves', 'personas', 'items'])`, and `--reupload-all` covers it.
- This follows the pipeline rule that images live on ImageKit, not in the repo, and keeps the icons reproducible.
- Lufelnet is already reachable from GitHub runners, and the script only downloads PNGs. It never evaluates the site's JavaScript (the rule in `p5x-mindscape-core-catalog`).
- A failed icon only warns. It must never block the weekly catalog PR.
- _Alternative considered:_ committing the two `.webp` files, as was done for the Wonder portrait. Rejected because the pipeline already has the ImageKit path, and a committed copy would bypass `ensureAsset` idempotency and the reupload flags.

### D2. Processing

- **Everlasting Incense:**
  1. Extract the right-hand bloom with a fixed `{ left, top, width, height }` box declared beside the table. Measure the box during apply from the 322×153 source; the bloom sits in roughly the right 55% and the full height.
  2. Resize with `fit: 'contain'` on a transparent background to 128×128 WebP.
- **Venus Gem:** `contain` to 128×128 WebP with no crop. Contain pads rather than stretches, which matters because the source is not square.
- Delivery: a new `getP5xItemIconUrl(localPath)` in `imagekit.ts` returns `tr:w-64,c-at_max`, enough for 2× at about 16px. When ImageKit is off, it falls back to the local path, like the sibling helpers.

### D3. One shared icon shape: `{ src: string; alt: string }`

- The same optional `icon` field goes on `RosterFilterChip`, `StatChip` props, and `SegmentedOption`.
- Each renders `<img src alt>` before its text, with a component class (`filter-chip-icon`, `stat-chip-icon`, `segmented-icon`).
- `controls.css` sizes them from tokens: height tied to the font size (`1.25em`), `width: auto`, `vertical-align: middle`, and an inline gap of `var(--spacing-xs)`.
- Using `em` keeps the icon in step with each component's own font size (filter chip 0.75rem, compact segmented buttons, stat chip) without a new token. If review wants a fixed size, add a `size.icon.inline` token instead.

### D4. Accessibility: decorative unless the text is ambiguous

| Surface              | Text                         | `alt`                               | Why                                                                               |
| -------------------- | ---------------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| Filter chip and pill | `Rose-gated` / `Venus-gated` | `""`                                | The text names the gate. The pill's `Remove filter …` name is composed from text. |
| Edit row             | `Rose Lv10` / `Venus`        | `""`                                | The text names it, and the `title` tooltip names the item.                        |
| Card summary chip    | `Gated` / `Gated`            | `Everlasting Incense` / `Venus Gem` | Both chips read "Gated", so without alt text they can't be told apart.            |

- Filter chips are always decorative, so their `icon` is a bare image URL rather than `{ src, alt }`, and it always renders `alt=""`. This keeps the pill's accessible name stable.

### D5. Labels and tooltips

- **Filter chips:**
  - `Rose-gated`, tooltip `Show only thieves waiting on Everlasting Incense`, no-match `No rose-gated thieves found.` (unchanged).
  - `Venus-gated`, existing tooltip (`…waits on a Venus Gem`), no-match unchanged.
- **Card chips:** `Gated`.
- **Edit options:**
  - `Rose Lv10` gets `title: 'Rose Lv10 — Everlasting Incense'`.
  - `Venus` gets `title: 'Venus — Venus Gem spent, whole tree'`.
- "Rose" stays as the player's shorthand for Everlasting Incense, since the item is drawn as a rose. Tooltips carry the official name.

### D6. Where the item constants live

A small hand-written module `src/pages/persona-5-phantom-x/gateItems.ts` exports `GATE_ITEMS = { everlastingIncense: { name, imageUrl }, venusGem: { … } }`, using the asset paths from D1.

- It is not under `src/data/`, which is reserved for generated files.
- The script's table and this module share only the two path strings. A unit test asserts both use the same `/assets/persona-5-phantom-x/items/` ids.

## Risks / Trade-offs

- [Lufelnet renames or moves `material-calc/img/`] → Uploaded icons stay on ImageKit, so only a re-upload would fail, and that just warns. Mitigation: the run lists the icon among failed images.
- [The bloom crop box is mis-measured] → Verify by viewing the uploaded 128² WebP during apply. After any re-crop, upload with `--reupload-items` and then purge the `getP5xItemIconUrl` URL. Same-path re-uploads stay cached for a year (the documented ImageKit purge rule).
- [Icons read poorly at about 16px against the chip's active accent background] → Check in Storybook, with icon variants for each component, before shipping.
- [Ghost tags lose the emoji] → Intended. Tests asserting `🌹 …` and `💎 …` strings are updated.
- [Third-party game art] → Same footing as the existing thief and persona art: Atlus/SEGA assets, reached via a fan site. Lufelnet is already credited in the weekly PR body.

## Migration Plan

1. Merge the PR, then run the update workflow by hand (or locally with ImageKit keys) so the icons exist on ImageKit before the deploy needs them.
2. Until the icons exist, `<img>` shows a broken image. Order is therefore: first run the script (task group 1), then merge the UI.
3. Rollback: revert the UI. The icons can stay on ImageKit unused.
