# Proposal

## Why

`p5x-mindscape-core-catalog` (PR #128) made `hasMindscapeCore` a generated catalog field sourced
from Lufelnet. Two things are still missing:

- **Review.** A new wave of flagged Thieves shows up only as `hasMindscapeCore: true` lines buried
  in the `thieves.ts` diff of the weekly auto-PR. Nothing asks the reviewer to check them against
  the patch notes.
- **Warning.** The next wave arrives as a failed weekly run ("unpinned key"). Lufelnet's KR table
  already lists the waves global will get next, so the pins could be written ahead of time.

The source and its rules are also not documented in `CLAUDE.md` yet.

## What Changes

- The weekly P5X workflow tees the script log and builds the auto-PR body in a file, the CZN
  pattern. The body gains:
  - a `### Mindscape Core added this run` section listing each `◆ core+` line, or "none";
  - a note to check each name against the official patch notes;
  - Lufelnet credit beside Prydwen.
- The update script also reads Lufelnet's KR table (`/data/character_info.js`) with the same no-eval
  scanner, as a **report only**:
  - It prints the pinned Thieves flagged in KR but not on global.
  - It prints unpinned KR-flagged keys with their English name, so the pin can be written early.
  - A KR fetch or parse failure only warns. The KR table never sets `hasMindscapeCore`.
- The scanner also captures each entry's `name_en` (the KR table carries it, the global one does
  not).
- `CLAUDE.md` "Catalog Data Sources (`p5x`)" documents:
  - the Lufelnet source and the no-eval rule;
  - the pins seed, and that an unpinned flag fails the run;
  - add-only flags and `--allow-removals`;
  - the KR report, and the review rule for the PR section.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `p5x-mindscape-core-catalog`: adds the review listing in the weekly PR body, the KR report-only
  heads-up, and Lufelnet credit in the PR body.

## Impact

- **Code:**
  - `scripts/lib/p5x-lufel.mjs` gains `name_en` capture and a KR-ahead report function, with tests.
  - `scripts/update-p5x-data.mjs` fetches and reports on the KR table.
- **CI:** `.github/workflows/update-p5x-data.yml` keeps a log and writes the PR body to a file.
- **Docs:** `CLAUDE.md`, plus `CONTEXT.md` (the Mindscape entry notes Core eligibility).
- **Runtime and data:** none. `thieves.ts` output is unchanged.
