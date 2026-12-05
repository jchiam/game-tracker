# Spec Delta

## MODIFIED Requirements

### Requirement: Thief catalog data file

The system SHALL maintain a static catalog of P5X Thieves in
`src/data/persona-5-phantom-x/thieves.ts`, exporting a `P5xThief` interface and a
`const ALL_THIEVES: P5xThief[]`. The file is **generated** by
`scripts/update-p5x-data.mjs` and SHALL carry the standard generated-file banner —
never hand-edited (per the repo-wide `src/data` rule).

Each entry SHALL have the fields: `id` (string, Prydwen slug, e.g. `ann-takamaki`),
`name` (string, display name), `codename` (string, e.g. `Panther`), `personaName`
(string, the bound Persona's display name, e.g. `Carmen`), `rarity` (`4 | 5`),
`role` (string — Prydwen's job value verbatim, e.g. `Single-target`, `Navigator`,
`Virtuoso`), `element` (string, e.g. `Fire`, `Psychokinesis`, `Gun`), `imageUrl`
(string, local path `/assets/persona-5-phantom-x/thieves/{id}.webp`), and
`hasMindscapeCore` (boolean, whether the Thief has Mindscape Core on the global server — see
`p5x-mindscape-core-catalog`).

#### Scenario: Catalog accessible at runtime

- **WHEN** any component imports `ALL_THIEVES` from `@/data/persona-5-phantom-x/thieves`
- **THEN** the full array of `P5xThief` entries is available with `id`, `name`, `codename`, `personaName`, `rarity`, `role`, `element`, `imageUrl`, and `hasMindscapeCore` fields

#### Scenario: Source taxonomy stored verbatim

- **WHEN** the update script maps a Prydwen character
- **THEN** `role` and `element` carry the source values unmodified (no rename to in-game role names), so new source vocabulary is data, not a code change

#### Scenario: Variant units are separate entries

- **WHEN** the source lists multiple variants of the same character (e.g. Tomoko and Seaside Tomoko)
- **THEN** each variant is a distinct catalog entry with its own `id`, and no variant-linking field exists

#### Scenario: Every entry carries the Mindscape Core flag

- **WHEN** `thieves.ts` is generated
- **THEN** every entry, fetched or overlay seed, has an explicit `hasMindscapeCore` boolean, `false` unless the Mindscape Core source flags it
