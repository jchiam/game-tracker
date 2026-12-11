## ADDED Requirements

### Requirement: Gate item icons

The P5X update script SHALL maintain two item icons on ImageKit for the
roster's rare-item gates, fetched from Lufelnet's material calculator through
the shared `ensureAsset` path:

| asset path                                                   | item                | source                                                     |
| ------------------------------------------------------------ | ------------------- | ---------------------------------------------------------- |
| `/assets/persona-5-phantom-x/items/everlasting-incense.webp` | Everlasting Incense | `https://lufel.net/apps/material-calc/img/skill_rose.png`  |
| `/assets/persona-5-phantom-x/items/venus-gem.webp`           | Venus Gem           | `https://lufel.net/apps/material-calc/img/mind_skill2.png` |

Each icon SHALL be a square transparent WebP at most 128 px. The Everlasting
Incense source (two roses on a stem, about 2:1) SHALL be cropped to its
single right-hand bloom by a fixed box declared in the script before the square
resize; the Venus Gem SHALL be padded, not stretched, to square. Like every
asset, an icon already on ImageKit is skipped unless `--reupload-items` (or
`--reupload-all`) is passed. A failed icon fetch or upload SHALL warn and be
listed among failed images; it SHALL NOT abort the catalog run. The script
SHALL only download images from Lufelnet; it never evaluates downloaded
JavaScript.

#### Scenario: Icons uploaded once

- **WHEN** the script runs and neither icon exists on ImageKit
- **THEN** both are fetched, processed to square WebP, and uploaded to their asset paths, and a later run skips them

#### Scenario: Forced reupload

- **WHEN** the script runs with `--reupload-items`
- **THEN** both icons are fetched and uploaded again even though they exist

#### Scenario: Icon failure does not block the catalog

- **WHEN** Lufelnet returns an error for an icon
- **THEN** the run warns naming the icon, lists it among failed images, and still regenerates the thief and persona catalogs
