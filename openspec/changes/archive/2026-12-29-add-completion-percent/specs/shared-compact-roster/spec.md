# Spec Delta

## MODIFIED Requirements

### Requirement: Tile content

A tile SHALL show the entity's portrait, its name, its level, its completion percentage, and its glance ladder. A game that scores equipment SHALL show that score's grade on the tile, and a card that wears the anodized temper edge SHALL wear it on the tile. A tile SHALL NOT show badges, summary lines, or a favorite, remove, or edit control.

#### Scenario: Scored game tile

- **WHEN** an HSR character at level 80 with open traces and a relic score of grade B is shown as a tile
- **THEN** the tile shows its portrait, name, `Lv80`, its completion percentage, the traces ladder, the grade B, and the temper edge

#### Scenario: Unscored game tile

- **WHEN** an R1999 arcanist is shown as a tile
- **THEN** the tile shows its completion percentage, no score grade, and no temper edge

#### Scenario: No controls on the tile

- **WHEN** any tile is rendered
- **THEN** it contains no favorite, remove, or edit control and no badge
