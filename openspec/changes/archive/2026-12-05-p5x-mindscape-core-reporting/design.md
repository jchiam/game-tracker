# Design

## Context

- `scripts/lib/p5x-lufel.mjs` scans Lufelnet tables into `Map<key, { hasInnate }>`.
- `scripts/update-p5x-data.mjs` already prints `    ◆ core+ <name> (<id>)` for each newly
  flagged Thief.
- `update-p5x-data.yml` runs the script without keeping its log, and passes a one-line `--body`.
  `update-czn-data.yml` shows the target pattern: `tee` the log, then build the body in a file.
- Lufelnet's KR table (`/data/character_info.js`, about 53 KB) uses the same shape as the global
  table, on the same Cloudflare-cached static host. The global file is already proven reachable
  from a GitHub runner (PR #128).

## Goals / Non-Goals

**Goals:**

- A reviewer sees each new Core wave as an explicit list with a check instruction.
- A maintainer sees the next wave and can pin it before global flags it.

**Non-Goals:**

- Failing or opening a PR because of KR-only drift. The KR table is advisory.
- Core progress tracking: the DB column, the level cap, the card section. Separate change.

## Decisions

### D1. The scanner captures `name_en` too

`scanObject` records a depth-2 `"name_en": "<string>"` property the same way it records
`has_innate`, so entries become `{ hasInnate, nameEn }`. `nameEn` is `null` when absent, which is
always the case for global entries.

- **Rejected:** a second regex pass over the KR text. It would reintroduce the nested-object
  ambiguity the scanner exists to avoid.

### D2. `reportKrAhead` is a pure function

`reportKrAhead({ krData, globalData, pins })` returns
`{ pinned: [{ key, id }], unpinned: [{ key, nameEn }] }`. It holds the KR-flagged keys that the
global table does not flag, split by whether a pin exists. The script resolves pinned ids to
catalog names when it prints.

### D3. The KR fetch is warn-only

The global and KR tables are fetched in parallel. The KR side is wrapped so that a rejection, or a
parse error from the scanner, turns into a `console.warn` and skips the report. The global path is
unchanged and stays fatal.

### D4. The workflow builds the PR body from the log

- The `Run update script` step becomes
  `set -o pipefail; node scripts/update-p5x-data.mjs | tee "$RUNNER_TEMP/p5x-update.log"`.
  `pipefail` keeps a script failure failing the step.
- `Create PR` writes `$RUNNER_TEMP/pr-body.md`:
  - the existing source sentence, now linking Lufelnet too;
  - `### Mindscape Core added this run`, filled from
    `grep -E '^    ◆ core\+ ' … | sed -E 's/^    ◆ core\+ /- /'`, or `- none`;
  - a note to check each against the official patch notes, and to clear a wrong flag by fixing the
    pin and re-running with `--allow-removals`.
- The KR report is not copied into the body. It stays a log section, because it matters mostly in
  runs that open no PR.

## Risks / Trade-offs

- [A KR-only heads-up opens no PR, so it is visible only in the Actions log] → Accepted. The
  report is advisory, and missing it costs only one failed weekly run ("unpinned key"), which
  names the key to pin.
- [KR keys for unreleased-on-global variants have no catalog entry yet, so they can't be pinned] →
  The report prints them as unpinned with `nameEn`. The maintainer pins them once the Thief is in
  the catalog.
- [The `◆` prefix drifts between the script and the workflow grep] → One fixed-prefix string,
  pinned by a test on the script's output function.
