# Spec Delta

## MODIFIED Requirements

### Requirement: Equipment score gap

For games with an equipment-match score, the score gap SHALL be open while the score's grade is below the equipment pass grade, and closed at the pass grade or any better grade. The pass grade SHALL be a single setting shared by every game, and SHALL be A. When no score can be computed because the entity has no build preferences, the score gap SHALL be closed.

#### Scenario: Grade below top is open

- **WHEN** a character's equipment score grades as B
- **THEN** the score gap is open and labelled with the current grade

#### Scenario: Pass grade is closed

- **WHEN** the score grades as A
- **THEN** the score gap is closed

#### Scenario: Top grade is closed

- **WHEN** the score grades as S
- **THEN** the score gap is closed

#### Scenario: Lowest score at the pass grade

- **WHEN** a character's equipment score is exactly the lowest score that grades as A
- **THEN** the score gap is closed

#### Scenario: Passing score leaves the list

- **WHEN** a party member's only unfinished investment is an equipment score that grades as A
- **THEN** the member has no open gaps and is not listed

#### Scenario: Same pass grade in every game

- **WHEN** an HSR character, a ZZZ agent, a CZN combatant, an N2E character, and a P5X thief each have an equipment score that grades as A
- **THEN** the score gap is closed for all five

#### Scenario: No preferences set

- **WHEN** a character has no build preferences and so no score
- **THEN** the score gap is closed
