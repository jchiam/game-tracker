# gate-item-icons Specification

## Purpose

Cross-game gate item icons: the in-game art for the rare items a tracked progression stalls on (P5X Everlasting Incense and Venus Gem, ZZZ Hamster Cage Pass). Each game declares its items in a script table and an app table, kept in step by one contract test, over a shared upload step (render, asset path, reupload flag, failure that only warns) and shared app helpers (icon URL, named and decorative icons).

## Requirements

### Requirement: Gate item tables

A game whose roster tracks a rare-item gate SHALL declare its gate items in two
tables kept in step:

- a script table in `scripts/lib/{game}-items.mjs`, exporting the game's asset
  directory and `GATE_ITEMS`, each entry `{ id, name, source, crop? }`;
- an app table in `src/pages/{game}/gateItems.ts`, exporting `GATE_ITEMS` keyed
  by item, each entry `{ name, imageUrl }`.

Each item `id` SHALL be kebab-case. Each `source` SHALL be an https image URL.
`crop`, when present, SHALL be a `{ left, top, width, height }` box in source
pixels. A single contract test SHALL list every game's pair of tables and fail
when an app entry's `name` or `imageUrl` differs from the script entry's `name`
and asset path. A game SHALL NOT declare item icons outside these tables.

#### Scenario: Tables in step

- **WHEN** the contract test runs and every game's app table names each script item with its asset path
- **THEN** the test passes

#### Scenario: Tables drift

- **WHEN** a script table entry is renamed or re-pathed and the app table is not
- **THEN** the contract test fails naming the game

### Requirement: Shared item icon upload step

The update scripts SHALL upload gate item icons through one shared step in
`scripts/lib/item-icons.mjs`, built on the shared `ensureAsset` skeleton. The
step SHALL:

- write each icon to `/assets/{game}/items/{id}.webp`, a path built in that
  module only;
- render each icon by extracting the `crop` box when given, then padding (never
  stretching) to a transparent 128 px square WebP;
- skip an icon already on ImageKit unless forced. Each script SHALL force the
  step with `--reupload-items` (and `--reupload-all`);
- return `{ uploaded, failed }`. A failed fetch, render or upload SHALL be
  listed by item `id` and warned about. It SHALL NOT throw or abort the
  catalog run.

Each script SHALL run the step after its catalogs are written. Game scripts
SHALL NOT re-implement rendering, path building or the upload loop.

#### Scenario: Icons uploaded once

- **WHEN** a script runs and an item icon is not on ImageKit
- **THEN** it is fetched, rendered to a 128² WebP and uploaded to `/assets/{game}/items/{id}.webp`, and a later run skips it

#### Scenario: Forced reupload

- **WHEN** a script runs with `--reupload-items`
- **THEN** every item icon of that game is fetched and uploaded again

#### Scenario: Crop before pad

- **WHEN** an item declares a `crop` box
- **THEN** the box is extracted from the source before the square pad

#### Scenario: Failure does not block the catalog

- **WHEN** an item source returns an error
- **THEN** the run warns naming the item and still writes its catalogs

### Requirement: Shared item icon helpers in the app

The app SHALL resolve gate item icons through `src/lib/gateItems.ts` and the
ImageKit helper `getItemIconUrl(localPath)`. `getItemIconUrl` SHALL return
`{endpoint}/tr:w-64,c-at_max{imagekit path}` when ImageKit is enabled and the
local path otherwise. `src/lib/gateItems.ts` SHALL export:

- `gateItemIconUrl(item)`, the item's icon URL;
- `namedGateIcon(item)`, `{ src, alt: item.name }`, for text that does not name
  the item (for example "Gated");
- `decorativeGateIcon(item)`, `{ src, alt: '' }`, for text that already names
  the gate.

A filter chip SHALL take the icon URL only (decorative), so its composed text
(pill, ghost tag, accessible name) never contains the icon. Game code SHALL NOT
define its own item icon URL helper or icon builders.

#### Scenario: Named icon

- **WHEN** a card chip reads "Gated" with a gate item icon
- **THEN** the icon's alt text is the item name

#### Scenario: Decorative icon

- **WHEN** an icon sits beside text that names the gate (a filter chip, a "Pass Lv12" option)
- **THEN** its alt text is empty

#### Scenario: ImageKit disabled

- **WHEN** ImageKit is not configured
- **THEN** `getItemIconUrl` returns the local asset path unchanged
