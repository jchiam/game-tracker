# Proposal

## Why

The weekly `Update CZN` workflow has failed on every run since the combatant and Partner lists moved to Game8 (#114): 2026-11-22 and 2026-11-29 both exited with `collection-browser data-react-props not found`. A probe run on a GitHub-hosted runner showed the cause. Game8 sits behind an AWS WAF bot challenge (`HTTP 202`, `x-amzn-waf-action: challenge`, an empty or `challenge.js` body), and the runner's datacenter IP is challenged whatever headers it sends. Runs from a residential IP pass, which is why local runs worked. The catalog has not been regenerated since, so Dahlia (combatant, released 2026-12-02) and Edelyn (her Partner) are missing.

Solving the challenge would mean evading Game8's bot protection, so the root-cause fix is to stop depending on Game8. CZN Meta Decks, already the combatant art source, publishes the game's own unit catalogs on its CDN (`catalog/v2/en/combatants.<hash>.json`, `partners.<hash>.json`). A second runner probe confirmed the page, both catalogs, and the art all answer a GitHub runner with HTTP 200. Locally, the catalogs reproduce every committed combatant and Partner, with matching class, attribute, rarity, and Partner faction values, plus Dahlia and Edelyn.

## What Changes

- Combatant and Partner lists and taxonomy come from the CZN Meta Decks catalogs, located through the `/characters` page each run. Game8 is removed as a source (`scripts/lib/czn-game8.mjs` deleted).
- Combatants are filtered on the catalog's `released` flag. Internal class and attribute names map to the display spelling through fixed tables; an unmapped value is emitted title-cased and warned about.
- The Partner catalog has no released flag and lists Partners that appear unreleased (Blanche and Capri, absent from Game8's Partner list on 2026-12-04). A new hold-back seed, `scripts/seeds/czn-partner-holds.json` (`[{ charId, name, note }]`), withholds them. Every other Partner is emitted, and the auto-PR body lists every added unit so review is the release gate.
- Partner icons become the face crop of the Partner's Meta Decks portrait (≤256 px), using the same face-crop path as combatants. Prydwen's Partner static query is no longer read (`scripts/lib/czn-partners.mjs` deleted). Existing icons are not re-uploaded.
- Combatant art has a single source, so the Prydwen card-art and Game8-icon fallback chain and the name join are removed. The art override seed keeps only the `face` box.
- Id pins key on the game's `charId` instead of Game8's item id.
- The catalog carries no combatant faction. Committed combatants keep the faction they were generated with, and new ones get `null`. The field is catalog-only, read by no UI.
- Memory Fragment sets stay on Prydwen; the runner probe confirmed its origin answers.

No breaking change: ids, asset paths, catalog shapes, and the database are untouched.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `czn-data-pipeline`: list source, release rules, Partner hold-back seed, Partner icon source, art fallback removal, charId id pins, runner reachability, PR body.
- `czn-combatant-catalog`: taxonomy is mapped to display spelling rather than copied verbatim; faction is carried forward.
- `czn-partner-catalog`: id pins key on `charId`; class and faction are mapped to display spelling.

## Impact

- `scripts/update-czn-data.mjs`, `scripts/lib/czn-metadecks.mjs`, `scripts/lib/czn-seeds.mjs`, `scripts/lib/czn-art.mjs` (renamed from `czn-combatant-art.mjs`) and their tests. `scripts/lib/czn-game8.mjs` and `scripts/lib/czn-partners.mjs` are deleted with their tests.
- `scripts/seeds/czn-id-pins.json` re-keyed, `scripts/seeds/czn-art-overrides.json` schema narrowed, `scripts/seeds/czn-partner-holds.json` added.
- `.github/workflows/update-czn-data.yml` (log tee, PR body), and the `Catalog Data Sources (czn)` section of `CLAUDE.md`.
- After merge, a manual dispatch of the workflow regenerates the catalogs with Dahlia and Edelyn and uploads their art.
