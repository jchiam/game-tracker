# Design

## Context

Evidence gathered 2026-12-04:

- **Game8 from a GitHub runner:** both list pages return `202`, `server: CloudFront`, `x-amzn-waf-action: challenge`, `x-cache: Error from cloudfront`. The bare `fetch` body is empty; with a browser user agent it is a 2 KB page loading `token.awswaf.com/.../challenge.js`. From a residential IP the same requests return the full 440 KB page.
- **Meta Decks and Prydwen from a GitHub runner:** `cznmetadecks.com/characters`, both CDN catalogs, the portraits, the face icons, Prydwen's `webpack.stats.json`, and its partners page-data all return `200` with no WAF or Cloudflare mitigation header.
- **Catalog shape:** `combatants.<hash>.json` is an array of 87 units `{ charId, name, className, egoType, rarity: 'SSR'|'SR', released, ... }`. 41 are `released: true`: the 40 committed combatants plus Dahlia. The rest are unreleased, numeric placeholder (`30004`), or test (`Battle Test 1`) units, all `released: false`. `partners.<hash>.json` is an array of 54 units `{ charId, name, className, factionId, rarity: 'RARITY_SSR'|'RARITY_SR'|'RARITY_R', ... }` with no released flag: the 51 committed Partners plus Edelyn, Blanche, and Capri. Game8 does not list Blanche or Capri (2026-12-04); it lists every other committed Partner.
- **Mapping check against the committed catalog:** class `knight` → Vanguard and the other five lower-cased; `egoType` maps 1:1 to the five attributes; rarities map 1:1. Partner `factionId` maps 1:1 to the committed spelling. The only name differences are the two pinned Partners (`Lillian`, `Westmacott`). Combatants carry no faction field. A dry run with uploads disabled produced a catalog diff of exactly `+ dahlia`, `+ edelyn`, and the banner and doc comments.
- **Art:** Partners have the same `portrait_character_{charId}.webp` (804×924) and `face_character_{charId}.webp` (124²) as combatants. The committed Partner icons (Prydwen, 160²) show the same face framing. The face matcher placed all 52 non-withheld Partners with confidence, with no icon fallbacks.

## Decisions

### D1. Meta Decks is the list source, not a self-hosted runner

Considered: a self-hosted runner on a residential IP keeping Game8; a local scheduled run; switching sources. Switching keeps the job on GitHub-hosted runners with no machine to keep online, and Meta Decks was already a dependency. The cost is a second-party data dependency on Meta Decks' catalog shape. Shape drift fails loudly (D6).

### D2. The combatant release gate is the catalog's `released` flag

The 2026-11-22 change ignored this flag only to keep a single source per concern ("Game8 decides what is released"); it recorded no failure of the flag. Today it matches Game8 exactly. A unit that flips early would be caught in PR review, the same gate as D3.

### D3. Partners default-open with a hold-back seed

The Partner catalog has no release signal, and it lists datamined Partners. Options: an allowlist seed (default-deny), or tying a Partner to a combatant's banner (no such link in the data). Default-deny recreates the manual step that let Edelyn slip. So every Partner is emitted, except those in `scripts/seeds/czn-partner-holds.json`, keyed by `charId` (stable across renames). The run prints every added unit and the workflow puts those lines in the PR body, so the reviewer checks each new Partner. A hold whose `charId` the catalog no longer lists is warned about.

### D4. Taxonomy maps through fixed tables

The catalog uses internal names (`knight`, `EGO_NARCISSISM`, `iron_rain`). Fixed tables map them to the spelling the catalog has always carried, so no committed value changes. Partner class must equal combatant class, because it is the equip join key. An unmapped value is emitted title-cased, keeping the open-taxonomy rule that a new value ships as data, and the run warns naming the unit so the table gets its display name. Edelyn's new `zera` faction is added as `Zera`; the game data carries no display text for it.

### D5. Combatant faction is carried forward

The catalog has no combatant faction, and no UI reads it. Dropping the field would churn the type and its test fixtures for no user-facing gain and lose data. Re-deriving it is impossible. The script reads each committed entry's faction and keeps it; a new combatant gets `null`.

### D6. One art source, no fallback chain

Every emitted combatant and Partner comes from the catalog that also keys its art, so a missing portrait is now an anomaly, not a routine case. The Prydwen card-art and Game8-icon fallbacks, the name join, and the `charId` override are removed. A Meta Decks failure aborts the whole run before anything is written: the catalogs and the art come from one site, so degrading would mean emitting nothing. A missing portrait for one unit is counted as `failed`, and the unit is still emitted.

### D7. Partner icons are face crops

Prydwen's Partner icons come from a frozen origin that lacks Edelyn, and the Game8 icon fallback is gone, so new Partners need a new icon source. The Meta Decks face crop (≤256 px) frames the face the same way as the committed 160² icons. Existing icons are skipped as already uploaded; `--reupload-partners` would regenerate them all.

## Risks

- **Meta Decks shape change or outage:** the run fails non-zero naming the page or catalog, the catalogs stay unchanged, and the weekly job shows red. This is the same failure mode as before, but now visible on the first run.
- **An unreleased Partner reaches main:** this only happens if a reviewer merges the auto-PR without checking the listed Partners. Recovery: add a hold and re-run with `--allow-removals`. A tracked row for the withheld Partner could exist only if a user picked it in the meantime.
