# Tasks

## 1. Source module

- [x] 1.1 Rewrite `scripts/lib/czn-metadecks.mjs`: `extractCatalogUrls` (both catalogs, English first), `mapCombatants` (released filter, class/attribute tables), `mapPartners` (hold-back, faction table), `mintedId`, and the portrait/face-icon URL builders. Verify with `scripts/lib/czn-metadecks.test.mjs`.
- [x] 1.2 Move `buildIdPins` (now keyed by `charId`) and `missingIds` into `scripts/lib/czn-seeds.mjs`, add `buildHolds`, and narrow `validateArtOverrides` to `{ id, face }`. Verify with `scripts/lib/czn-seeds.test.mjs`.
- [x] 1.3 Rename `czn-combatant-art.mjs` to `czn-art.mjs`. Drop `resolveCombatantArt`, and generalise the face loop as `seedFaces` with a `labelFor` option. Verify with `scripts/lib/czn-art.test.mjs`.
- [x] 1.4 Delete `scripts/lib/czn-game8.mjs` and `scripts/lib/czn-partners.mjs` with their tests.

## 2. Seeds

- [x] 2.1 Re-key `scripts/seeds/czn-id-pins.json` to `charId` (`20033` → `lilian`, `30044` → `westmaccot`).
- [x] 2.2 Add `scripts/seeds/czn-partner-holds.json` with Blanche (`20023`) and Capri (`20028`).

## 3. Script and workflow

- [x] 3.1 Rewrite the combatant and Partner paths of `scripts/update-czn-data.mjs`: fetch and map both catalogs before any upload or write, carry the combatant faction forward, upload combatant portraits and faces and Partner face-crop icons from Meta Decks, and print added units as `    + <kind> <name> [...]`. Verify with a run with uploads disabled (`IMAGEKIT_PRIVATE_KEY=`). Verified: the catalog diff is `+ dahlia`, `+ edelyn`, and the banner and doc comments; Blanche and Capri are withheld; 41 faces and 52 Partner icons were built with no icon fallbacks.
- [x] 3.2 In `.github/workflows/update-czn-data.yml`, tee the script log and build the PR body from it, with the added units and the hold-back review rule.
- [x] 3.3 Prove reachability from a GitHub-hosted runner with a throwaway probe workflow (deleted afterwards). Verified: Game8 `202` WAF challenge; Meta Decks page, catalogs, and art `200`; Prydwen `200`.

## 4. Docs

- [x] 4.1 Rewrite the `Catalog Data Sources (czn)` section of `CLAUDE.md`.

## 5. After merge

- [ ] 5.1 Dispatch `Update CZN` on main. Check that the auto-PR adds Dahlia and Edelyn, lists them in the body, and uploads their portrait, face, and icon.
