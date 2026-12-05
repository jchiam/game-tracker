# Spec Delta

## ADDED Requirements

### Requirement: Newly flagged Thieves listed for review

The script SHALL print each Thief that gains the flag in a run on its own line with a fixed prefix.
The weekly P5X workflow SHALL copy those lines into the auto-PR body under a Mindscape Core heading,
with a note to check each against the official patch notes.

#### Scenario: Weekly PR lists the new wave

- **WHEN** the weekly workflow run flags two Thieves for the first time
- **THEN** the auto-PR body lists both Thieves by name and id under a "Mindscape Core added this run" heading, followed by the patch-notes review note

#### Scenario: No new flags

- **WHEN** a weekly run opens a PR for other catalog changes and no Thief gains the flag
- **THEN** the PR body's Mindscape Core section reads "none"

### Requirement: KR table is a report only

The script SHALL also read Lufelnet's Korean table (`/data/character_info.js`) with the same
lexical scan. It SHALL report KR-flagged entries not flagged on global as an early warning. The KR
table SHALL never set `hasMindscapeCore`, and a failure to fetch or parse it SHALL only warn.

#### Scenario: Pinned Thief ahead in KR

- **WHEN** the KR table flags a pinned key that the global table does not
- **THEN** the run prints that Thief's name and id under a "flagged in KR, not yet global" heading, and its `hasMindscapeCore` stays `false`

#### Scenario: Unpinned key ahead in KR

- **WHEN** the KR table flags a key that no pin lists and the global table does not flag
- **THEN** the run prints that key with its English name under the same heading, marked as needing a pin, and the run does not fail

#### Scenario: KR table unavailable

- **WHEN** the KR table fetch or parse fails
- **THEN** the run warns and continues, and the global result is written as normal

### Requirement: Lufelnet credited in the weekly PR

The weekly P5X auto-PR body SHALL credit Lufelnet as the Mindscape Core source, alongside Prydwen.

#### Scenario: PR body names both sources

- **WHEN** the weekly workflow opens a P5X data PR
- **THEN** its body links Prydwen and Lufelnet
