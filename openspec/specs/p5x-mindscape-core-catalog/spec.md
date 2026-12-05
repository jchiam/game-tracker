# p5x-mindscape-core-catalog Specification

## Purpose

Sources which P5X Thieves have Mindscape Core on the global server. The flag comes from Lufelnet's
global character table, joined to catalog ids through a hand-kept pins seed. It is guarded so that
source drift fails the weekly update loudly and never silently changes the flag.

## Requirements

### Requirement: Global Mindscape Core flag source

The P5X update script SHALL fetch Lufelnet's global character table
(`https://lufel.net/data/character_info_glb.js`) on every run. It SHALL treat an entry carrying
`has_innate: true` as a Thief with Mindscape Core on global. Each catalog entry's `hasMindscapeCore`
SHALL be `true` exactly when a flagged entry maps to that entry's `id`.

#### Scenario: Launch wave flagged

- **WHEN** the script runs while the global table flags the 4.14 wave (Yusuke, Yumi, Seaside Tomoko, Justine & Caroline)
- **THEN** `yusuke-kitagawa`, `yumi-shiina`, `tomoko-noge-seaside`, and `justine-and-caroline` have `hasMindscapeCore: true` and every other entry has `false`

#### Scenario: New wave arrives

- **WHEN** Lufelnet adds `has_innate: true` to a further global entry that has a pin
- **THEN** the next run sets that Thief's `hasMindscapeCore` to `true` with no other hand edit

### Requirement: Downloaded source is never evaluated

The script SHALL extract the table by lexical scanning only. The downloaded file SHALL never be
executed, evaluated, or loaded as a module.

#### Scenario: Table read as text

- **WHEN** the script processes the global table
- **THEN** it parses the response body as text, and no code path passes that text to `eval`, `new Function`, `vm`, `import`, or `require`

### Requirement: Pins seed joins source keys to thief ids

The system SHALL maintain `scripts/seeds/p5x-lufel-pins.json`, a hand-edited JSON array of
`{ lufelKey, id, note? }`. Each pin maps Lufelnet's entry key, a Korean display name, to a catalog
Thief `id`. Every flagged key SHALL resolve only through a pin. The script SHALL NOT match names by
any heuristic.

#### Scenario: Flagged key without a pin

- **WHEN** the global table flags a key that no pin lists
- **THEN** the script exits non-zero before codegen, names the key, and `thieves.ts` is left unchanged

#### Scenario: Pin to a Thief missing from the catalog

- **WHEN** a flagged key's pin names an `id` absent from the merged catalog (fetched plus overlay seed)
- **THEN** the script exits non-zero naming the `id` and telling the maintainer to add the Thief to the overlay seed first

#### Scenario: Invalid pins seed

- **WHEN** the pins seed is not an array, or an entry lacks `lufelKey` or `id`, or a `lufelKey` or an `id` appears twice
- **THEN** the script exits non-zero before any fetch result is written

#### Scenario: Unused pins are allowed

- **WHEN** a pin's `lufelKey` is not flagged in the global table
- **THEN** the run proceeds, so pins can be added ahead of a wave

### Requirement: Flags are add-only

A run SHALL NOT turn a committed `hasMindscapeCore: true` to `false`, unless the
`--allow-removals` flag is passed.

#### Scenario: Flag would be dropped

- **WHEN** a Thief committed with `hasMindscapeCore: true` is not flagged by the current run
- **THEN** the script exits non-zero listing the Thieves that would lose the flag, and `thieves.ts` is left unchanged

#### Scenario: Deliberate removal

- **WHEN** the same run is invoked with `--allow-removals`
- **THEN** the flag is cleared and the run warns naming each cleared Thief

### Requirement: Source shape drift fails loudly

The script SHALL exit non-zero without writing when the global table cannot be fetched, when no
`characterData` object is found in it, or when it yields zero flagged entries while the committed
catalog holds any `true` flag.

#### Scenario: Restructured table

- **WHEN** the fetched file no longer contains a `characterData` assignment the scanner recognizes
- **THEN** the script exits non-zero with a shape-changed message, and `thieves.ts` is left unchanged

#### Scenario: Flags vanish wholesale

- **WHEN** the table parses but no entry carries `has_innate: true` while committed flags exist
- **THEN** the script exits non-zero even when `--allow-removals` is passed
