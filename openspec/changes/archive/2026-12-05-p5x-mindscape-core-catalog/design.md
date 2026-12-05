# Design

## Context

`scripts/update-p5x-data.mjs` builds `thieves.ts` from Prydwen's page-data. The CloudFront origin it
reads (`d2ankz0m1a0dsp.cloudfront.net`) was last modified on 2026-04-27, and its data has no
Mindscape Core field. Lufelnet serves two static, Cloudflare-cached JavaScript files. Each is a
global assignment, not JSON:

```
window.characterList = window.characterList || { mainParty: [...], supportParty: [...] };
Object.assign(window.characterData, {
    "유스케": { ..., "has_innate": true, ... },
    "J&C":    { ..., "has_innate": true, ... },
    ...
});
```

- `character_info_glb.js` (global, about 6 KB) carries `has_innate: true` on exactly the 4.14 wave.
- `character_info.js` (KR, about 53 KB) flags 17 entries. It also carries `name_en`, which the
  global file omits.
- Entry values can nest objects (`minimum_stats_glb`), so one flat regex cannot bound an entry.
- `robots.txt` is `Allow: /`. A bot user-agent gets 200 with no challenge, checked from a
  workstation only.

## Goals / Non-Goals

**Goals:**

- The flag is derived on every run, and source drift turns into a failed run, not a wrong catalog.
- The parse and guard logic sits in a pure module, unit-tested with fixture strings.

**Non-Goals:**

- Reading any other Lufelnet field (roles, stats, names) into the catalog.
- Joining by name automatically. The pins seed is the only join.
- An override seed to force a flag on or off. Pins plus `--allow-removals` cover the known cases.
  An override seed can come later if Lufelnet ever lags the game.

## Decisions

### D1. A lexical scanner, not eval and not one big regex

`scripts/lib/p5x-lufel.mjs` exports `parseLufelCharacterData(text)`. It works in three steps:

1. Locate `Object.assign(window.characterData, {`, or the `window.characterData = {` form, by regex.
2. From the opening `{`, walk characters with a small state machine that tracks string literals
   (`"` and `'`, with escapes) and brace depth. This finds each top-level `"key": { … }` span and
   the end of the object.
3. While inside an entry, check only that entry's own top-level properties: a `"has_innate"` key
   followed by `: true`. Nested objects are walked but never inspected.

It returns `Map<key, { hasInnate }>`. If no assignment is found, the result is a shape-changed
error. If the object never closes, that is also a shape-changed error.

- **Why:** the repo rule (CZN fragments) bans evaluating downloaded JavaScript. Running it in `vm`
  would still execute third-party code in CI.
- **Rejected:** one flat regex over the file. Nested objects make entry boundaries ambiguous, so a
  `has_innate` inside a nested object could be credited to the wrong key.
- **Rejected:** converting the JS to JSON by text substitution. It breaks on trailing commas,
  comments, and single quotes, all of which hand-edited JS like this tends to grow.

### D2. A pins seed keyed by Lufelnet's KR name

`scripts/seeds/p5x-lufel-pins.json` is `[{ lufelKey, id, note? }]`. It starts with four pins
(`유스케`, `유우미`, `토모코·여름`, `J&C`). When a new wave appears, the weekly run aborts naming the
unpinned key, and the maintainer adds the pin in that PR's branch. A pin can also be added ahead of a
wave, because unused pins are allowed.

- **Why:** the KR keys are Lufelnet's identity for an entry, shared by both files. English names do
  not line up with our ids ("Seaside Tomoko" is `tomoko-noge-seaside`, "J&C" is
  `justine-and-caroline`). The global file has no `name_en` at all.
- **Rejected:** slugifying the KR file's `name_en`. It fails silently on variants and renames,
  which is exactly the bug class the CZN id pins exist to stop.

### D3. Guards run in a pure function before codegen

`resolveMindscapeCore({ globalData, pins, catalogIds, committedTrue, allowRemovals })` returns
`{ flaggedIds, added, removed }` or throws. The checks run in this order:

1. Pins are valid.
2. Every flagged key has a pin.
3. Every pinned id is in the catalog.
4. The wholesale-vanish guard fires: zero flags while `committedTrue` is non-empty. This one is
   **not** bypassable.
5. The removal guard fires: `committedTrue \ flaggedIds` is non-empty and `allowRemovals` is unset.

`main()` calls it after the Prydwen plus overlay merge and before `generateThievesTs`, so every
abort leaves `thieves.ts` untouched. `--allow-removals` is parsed directly from `argv`. It is not a
`--reupload-*` flag, so `parseReuploadFlags` does not apply.

`loadExistingThieves` gains a `hasMindscapeCore` capture. A pre-change file without the field reads
as `false`, so the first run counts as a bootstrap with no removals.

### D4. The global fetch is fatal

The global file is the only source, so any fetch or parse error aborts. It is fetched with a new
`fetchText(url)` in `pipeline.mjs`, the sibling of `fetchJSON` with the same status check. The KR
file is not fetched in this change. The KR heads-up report is deferred.

### D5. Added and removed flags are logged, not surfaced in the PR body

The run prints each newly flagged and each cleared Thief by name and id in its console output.
Copying them into the auto-PR body is deferred. Until then, the reviewer sees the change as the
`hasMindscapeCore: true` lines in the `thieves.ts` diff.

### D6. Seeds do not carry the flag

Overlay seed entries in `p5x-thieves.json` get `hasMindscapeCore` from the same resolution as
fetched entries, so a seed Thief can be pinned. The seed validator does not gain the field. If a
seed sets the field anyway, the run ignores it.

### D7. Prove reachability with a throwaway CI step

New workflow files cannot be dispatched before they reach `main`. Dispatching the real update
workflow on the branch would push a data PR. So the PR adds a temporary `lufel-reachability` job to
`ci.yml`, which runs on `pull_request`: it runs `curl -fsS` on the global file and asserts that
`has_innate` appears. The job is removed in a follow-up commit before merge, once it has passed.

## Risks / Trade-offs

- [Lufelnet restructures or renames `has_innate`] → The shape and wholesale-vanish guards fail the
  weekly run. The repair is a scanner or pin edit, and the catalog keeps its last good flags.
- [Lufelnet lags the game, so a wave is live but unflagged] → The flag arrives late, never wrong. A
  manual override seed is deliberately deferred (Non-Goals).
- [Cloudflare starts challenging bots] → The weekly run fails loudly. Same exposure CZN had with
  Game8. D7 lowers the odds that we adopt a source CI can't reach.
- [`has_innate` means something other than Mindscape Core] → Evidence: the global flags match the
  4.14 wave exactly, and the site renders the section with `innate/core.png`. Each new wave shows
  up in the `thieves.ts` diff of the weekly PR for review (D5).
- [A KR key is renamed upstream, breaking a pin] → It surfaces as "flagged key without a pin",
  naming the new key. Re-pin it.

## Migration Plan

- There are no data migrations. The field is generated, and no runtime consumer exists yet.
- The first run adds `hasMindscapeCore` to every entry, `true` for the four 4.14 Thieves.
- Test fixtures that build `P5xThief` literals gain `hasMindscapeCore: false`.
- Rollback: revert the commit. The prior `thieves.ts` has no field and nothing reads it.
