# Tasks

## 1. Prove the source from CI

- [x] 1.1 Add a temporary `lufel-reachability` job to `.github/workflows/ci.yml` that `curl -fsS`es `https://lufel.net/data/character_info_glb.js` and asserts `grep -q has_innate`; verify it passes on the PR's GitHub-hosted runner before any later group is merged (stop and revisit the source if it fails)

## 2. Parser and guards (pure module)

- [x] 2.1 Add `fetchText(url)` to `scripts/lib/pipeline.mjs` beside `fetchJSON` (same non-2xx error); verify with a unit test using a stubbed `fetch`
- [x] 2.2 Create `scripts/lib/p5x-lufel.mjs` with `parseLufelCharacterData(text)` (string- and escape-aware brace scanner per design D1, no `eval`/`Function`/`vm`/`import`); verify `scripts/lib/p5x-lufel.test.mjs` covers: the `Object.assign(window.characterData, {…})` and `window.characterData = {…}` forms, nested objects inside an entry not leaking `has_innate` to the wrong key, braces and quotes inside string values, missing assignment → shape error, unclosed object → shape error
- [x] 2.3 Add `validateLufelPins(pins)` to the same module (array, required `lufelKey`/`id`, duplicate `lufelKey` or `id` rejected); verify with unit tests for each failure and a valid seed
- [x] 2.4 Add `resolveMindscapeCore({ globalData, pins, catalogIds, committedTrue, allowRemovals })` per design D3 (unpinned flagged key, pin to unknown id with the "add to overlay seed" message, wholesale-vanish not bypassable, removal guard bypassable, unused pins allowed, returns `flaggedIds`/`added`/`removed`); verify unit tests cover every scenario under the pins, add-only, and shape-drift requirements

## 3. Wire into the update script

- [x] 3.1 Create `scripts/seeds/p5x-lufel-pins.json` with the four 4.14 pins (`유스케`→`yusuke-kitagawa`, `유우미`→`yumi-shiina`, `토모코·여름`→`tomoko-noge-seaside`, `J&C`→`justine-and-caroline`); verify each key is copied byte-for-byte from the live global file and each `id` exists in `thieves.ts`
- [x] 3.2 Extend `loadExistingThieves` in `scripts/update-p5x-data.mjs` to capture `hasMindscapeCore` (absent → `false`); verify against the current committed file (all `false`, no removals)
- [x] 3.3 In `main()`, fetch the global table with `fetchText` (fatal), load and validate pins, call `resolveMindscapeCore` after the Prydwen + overlay merge and before codegen, parse `--allow-removals` from `argv`, and log added/cleared flags by name and id; verify a local run with one pin removed exits non-zero naming the key and leaves `thieves.ts` unchanged (`git diff --quiet`)
- [x] 3.4 Emit `hasMindscapeCore: boolean` in the `P5xThief` interface and on every entry in `generateThievesTs`; verify `node scripts/update-p5x-data.mjs` regenerates `thieves.ts` with exactly the four `true` entries
- [x] 3.5 Add `hasMindscapeCore: false` to the `P5xThief` fixtures in `AddThiefModal.test.tsx`, `RevelationEditorModal.test.tsx`, `ThiefCard.test.tsx`, `P5xPage.test.tsx`, and `src/utils/revelationScoring.test.ts` where TypeScript requires it; verify `npm run build` and `npm test` pass

## 4. Integration

- [x] 4.1 Remove the temporary `lufel-reachability` job from `ci.yml` after it has passed; verify `ci.yml` matches `main`
- [x] 4.2 Run `npx openspec validate --all`, `npm run lint`, `npm run format:check`, `npm test`, and `npm run build`; verify all pass
