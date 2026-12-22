## ADDED Requirements

### Requirement: Roster games declare a lazy brief source

Every roster-modality `GAMES` entry SHALL carry a lazy `brief` source that resolves to
the game's Priority config, a loader for the user's live tracked entities, and a loader
for the user's parties. Collection-modality entries SHALL NOT carry one. The source
SHALL be loaded on demand, so the registry imports no game's catalog, services, or
Priority config.

#### Scenario: Roster game declares a brief source

- **WHEN** the registry is read
- **THEN** every entry with modality `roster` has a `brief` source and the Digimon entry has none

#### Scenario: Same config as the game page

- **WHEN** a roster game's `brief` source is loaded
- **THEN** its Priority config is the one the game page passes to its Grind Brief

#### Scenario: Brief source stays lazy

- **WHEN** the app loads the home page
- **THEN** no game's Priority config, catalog, or roster service is loaded until a game page or the dashboard asks for it
