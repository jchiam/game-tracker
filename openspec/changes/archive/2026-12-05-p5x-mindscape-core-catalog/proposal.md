# Proposal

## Why

P5X global Ver. 4.14 (live after the 2026-11-26 maintenance) shipped **Mindscape Core**, a per-Thief
system that raises the level cap from 80 to 100 and grants two new passives. It is only available on
a hand-picked set of Thieves that the game extends in waves (launch wave: Yusuke Kitagawa, Yumi
Shiina, Seaside Tomoko, Justine & Caroline). Tracking Core progress later needs a reliable answer to
"which Thieves have Mindscape Core on global?" first. Prydwen, the current thief source, has no such
field, and its CloudFront origin stopped receiving builds on 2026-04-27.

Lufelnet (`lufel.net`) publishes a global character table (`/data/character_info_glb.js`). It flags
exactly the 4.14 wave with `has_innate: true`, and the site renders that section with its
`innate/core.png` Mindscape Core icon. This change adopts it as the flag's source.

## What Changes

- `P5xThief` gains `hasMindscapeCore: boolean`, emitted for every catalog entry, overlay seed
  entries included.
- `scripts/update-p5x-data.mjs` fetches Lufelnet's global table as text. A lexical scan extracts it,
  and the downloaded JavaScript is **never evaluated**. The script collects the entry keys flagged
  `has_innate: true`.
- The new hand-kept pins seed `scripts/seeds/p5x-lufel-pins.json` (`[{ lufelKey, id, note }]`) maps
  each Lufelnet key, a Korean display name, to a thief `id`.
- These failures abort before codegen and name the cause:
  - A flagged key with no pin.
  - A pin to an `id` missing from the catalog. Add the thief to the overlay seed first.
  - A malformed pins seed.
  - A table with the wrong shape.
  - Zero global flags while the committed catalog holds any `true`.
- Flags only ever get added. A run that would turn a committed `true` to `false` aborts listing the
  thieves, unless `--allow-removals` is passed.
- Before merge, a throwaway CI step proves Lufelnet is reachable from a GitHub-hosted runner. This
  is the CZN rule for any new source.

Deferred to a follow-up change:

- The KR "flagged in KR, not yet global" report.
- Listing new flags in the weekly auto-PR body, with the matching workflow change.
- Lufelnet attribution in the auto-PR body. The generated-file banner already credits it.
- `CLAUDE.md` and `CONTEXT.md` docs.
- Core tracking: the DB column, the level cap raise to 100, the card section, and the filter.

## Capabilities

### New Capabilities

- `p5x-mindscape-core-catalog`: sourcing the per-Thief Mindscape Core eligibility flag from
  Lufelnet's global character table. Covers the pins seed join, the no-eval parse, the add-only
  guard, and the shape-drift guards.

### Modified Capabilities

- `p5x-thief-catalog`: the `P5xThief` entry shape gains `hasMindscapeCore`.

## Impact

- **Code:** `scripts/update-p5x-data.mjs`, a new `scripts/lib/p5x-lufel.mjs` with
  `scripts/lib/p5x-lufel.test.mjs`, a text-fetch helper in `scripts/lib/pipeline.mjs`, the new seed
  `scripts/seeds/p5x-lufel-pins.json`, the regenerated `src/data/persona-5-phantom-x/thieves.ts`,
  and `P5xThief` test fixtures.
- **CI:** `ci.yml` gets a temporary reachability job, removed before merge. `update-p5x-data.yml`
  is unchanged.
- **Runtime:** none. No consumer reads `hasMindscapeCore` yet.
- **Dependency:** Lufelnet is a single fan site with no API contract. A restructure fails the weekly
  run loudly, never silently.
