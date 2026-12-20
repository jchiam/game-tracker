# Spec Delta

## ADDED Requirements

### Requirement: Card sheet portrait framing

In the card sheet, the card header's height SHALL scale with its width at a fixed 4:3 ratio, so the header shows the top three quarters of the square portrait at every phone width. The sheet SHALL NOT use a fixed header height. The full card grid's header SHALL keep its existing height. The rule SHALL be the same for every roster-modality game, with no per-game or per-character framing.

#### Scenario: Header follows the sheet width

- **WHEN** the card sheet is open in a 400px-wide viewport
- **THEN** the card header is three quarters as tall as it is wide (about 300px)

#### Scenario: Same framing at another width

- **WHEN** the card sheet is open in a 360px-wide viewport
- **THEN** the card header is three quarters as tall as it is wide (about 270px)

#### Scenario: Face stays in frame for a close-up portrait

- **WHEN** the card sheet opens for a Honkai: Star Rail character whose portrait is a close-up with the eyes near the middle
- **THEN** the header shows the character's eyes and mouth, not only the hair and forehead

#### Scenario: Grid card unchanged

- **WHEN** a roster card is shown in the full card grid rather than the sheet
- **THEN** its header keeps the grid card's height
