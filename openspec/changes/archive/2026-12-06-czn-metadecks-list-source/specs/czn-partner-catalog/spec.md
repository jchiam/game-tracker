## MODIFIED Requirements

### Requirement: Partner catalog data file

The system SHALL maintain a static catalog of CZN Partners in `src/data/chaos-zero-nightmare/partners.ts`, exporting a `CznPartner` interface and `const ALL_CZN_PARTNERS: CznPartner[]`. Each entry SHALL have `id` (kebab-case slug), `name`, `rarity` (`3 | 4 | 5`), `class` (string), `faction` (string or `null` when the Partner belongs to no faction), and `imageUrl` (`/assets/chaos-zero-nightmare/partners/{id}.webp`). Entries SHALL be ordered by rarity descending, then name ascending.

#### Scenario: Catalog accessible at runtime

- **WHEN** any component imports `ALL_CZN_PARTNERS` from `@/data/chaos-zero-nightmare/partners`
- **THEN** the full array of `CznPartner` entries is available with `id`, `name`, `rarity`, `class`, `faction`, and `imageUrl` fields

#### Scenario: Three rarity tiers

- **WHEN** the catalog is regenerated from the current source
- **THEN** every entry's `rarity` is 3, 4, or 5, and a source rarity outside that set aborts the run

### Requirement: Partner id minted from the name

Each Partner's `id` SHALL be the kebab-case slug of its `name` (e.g. `Akad` → `akad`, `Mei Lin` → `mei-lin`), unless `scripts/seeds/czn-id-pins.json` pins the source unit's `charId` to a committed id. The run SHALL abort on a duplicate minted id rather than emit two entries sharing one. Tracked rows and the overlay seed key on this id. Once assigned, it never changes, even when the source's spelling of the `name` does.

#### Scenario: Id derived from name

- **WHEN** the update script maps a source Partner named `Akad` with no pin
- **THEN** the emitted entry has `id: 'akad'`

#### Scenario: Two names slugify alike

- **WHEN** two source units would mint the same id
- **THEN** the script exits non-zero naming both Partners and the committed catalog is left unchanged

#### Scenario: Pinned id survives a respelling

- **WHEN** the source spells a Partner `Westmacott` and the pin file maps its `charId` (`30044`) to `westmaccot`
- **THEN** the emitted entry keeps `id: 'westmaccot'` with `name: 'Westmacott'`, so tracked `partner_id` and `partner_preferences` values still resolve

### Requirement: Partner class shares the combatant vocabulary

A Partner's `class` SHALL be an open `string`, mapped from the source's internal class name through the same table as `CznCombatant.class` (Striker, Vanguard, Ranger, Hunter, Psionic, Controller). The spellings must match, because class equality is the join key that scopes a Combatant's Partner picker. `faction` SHALL be mapped from the source's faction id to its display spelling (an unmapped id emitted title-cased), and is catalog-only.

#### Scenario: Class equality joins Partner to Combatant

- **WHEN** a Combatant with `class: 'Striker'` scopes its Partner options
- **THEN** exactly the catalog entries with `class === 'Striker'` are offered

#### Scenario: Unknown class in a future update

- **WHEN** a future regeneration introduces a class string with no combatant counterpart
- **THEN** the entry is emitted and is never offered to any Combatant until a Combatant carries that class
