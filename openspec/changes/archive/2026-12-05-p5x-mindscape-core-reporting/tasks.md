# Tasks

## 1. Scanner and report (pure module)

- [x] 1.1 Extend `scanObject` in `scripts/lib/p5x-lufel.mjs` to capture an entry's own depth-2 `"name_en"` string as `nameEn` (`null` when absent; nested `name_en` ignored); verify new `p5x-lufel.test.mjs` cases for present, absent, and nested
- [x] 1.2 Add `reportKrAhead({ krData, globalData, pins })` returning `{ pinned: [{ key, id }], unpinned: [{ key, nameEn }] }` for KR-flagged keys not flagged on global; verify tests cover pinned-ahead, unpinned-ahead, flagged-in-both (omitted), and an empty result
- [x] 1.3 Add `formatCoreAddedLine(name, id)` returning `    ◆ core+ <name> (<id>)` and use it in the script's existing print; verify a test pins the exact string and that it matches the workflow grep `^    ◆ core\+ `

## 2. Script wiring

- [x] 2.1 In `scripts/update-p5x-data.mjs`, fetch `https://lufel.net/data/character_info.js` in parallel with the global table, warn-only on fetch or parse failure (design D3), and print the KR-ahead report under a `Flagged in KR, not yet global:` heading (pinned as `name (id)`, unpinned as `key — nameEn (needs a pin)`); verify a real run prints the expected 13 KR-ahead entries and leaves `thieves.ts` unchanged (`git diff --quiet -- src/data`)
- [x] 2.2 Verify the warn-only path: run once with the KR URL pointed at a 404 (temporary local edit, reverted) and confirm a warning, exit 0, and `src/data` unchanged

## 3. Weekly workflow

- [x] 3.1 Update `.github/workflows/update-p5x-data.yml` per design D4 (`set -o pipefail` + `tee` log, body file with Prydwen + Lufelnet credit, `### Mindscape Core added this run` section or `- none`, review note, `--body-file`); verify by running the body-building block locally in Git Bash against a sample log with two `◆ core+` lines and against one with none

## 4. Docs

- [x] 4.1 Update `CLAUDE.md` "Catalog Data Sources (`p5x`)" with the Lufelnet source, no-eval rule, pins seed and fail-on-unpinned, add-only + `--allow-removals`, KR report-only, and the PR review rule; verify `npm run format:check`
- [x] 4.2 Update the Mindscape entry in `CONTEXT.md` to name Mindscape Core and `hasMindscapeCore` as per-Thief eligibility sourced from Lufelnet; verify the term is defined once

## 5. Integration

- [x] 5.1 Run `npx openspec validate --all`, `npm run lint`, `npm run format:check`, `npm test`, and `npm run build`; verify all pass
