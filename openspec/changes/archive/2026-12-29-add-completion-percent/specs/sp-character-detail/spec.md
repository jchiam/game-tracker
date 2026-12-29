# Spec Delta

## MODIFIED Requirements

### Requirement: SP roster sort modes

The roster view SHALL offer three sort modes: alphabetical (the default), level, highest first, and completion, highest first (see `shared-completion-percent`). All apply within the shared favorited-first ordering.

#### Scenario: Level sort selected

- **WHEN** user switches the roster sort to level
- **THEN** characters are ordered by level descending within the favorite and non-favorite groups

#### Scenario: Alphabetical sort

- **WHEN** the roster sort is alphabetical
- **THEN** characters are ordered by name within the favorite and non-favorite groups
