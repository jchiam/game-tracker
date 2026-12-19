## ADDED Requirements

### Requirement: Picker marks previously removed entities

The add-entity picker SHALL accept the game's removed entities alongside its tracked entities. A listed entity that was removed SHALL show a "Restores build" tag beside its badges, and adding it SHALL go through the same add callback as any other entity. Removed entities SHALL remain in the list, since they are not tracked. Per-game picker wrappers SHALL pass their roster's removed entities.

#### Scenario: Removed entity is tagged

- **WHEN** the picker opens and one listed entity was removed earlier
- **THEN** that entity's row shows a "Restores build" tag, and rows for never-tracked entities show no tag

#### Scenario: Adding a tagged entity

- **WHEN** the user adds an entity whose row shows the "Restores build" tag
- **THEN** the add callback is called with that catalog entity, exactly as for an untagged row

#### Scenario: No removed entities

- **WHEN** the picker is given no removed entities
- **THEN** no row shows the tag and the list is unchanged
