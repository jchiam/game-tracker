# Spec Delta

## ADDED Requirements

### Requirement: Card can open edit mode on request

A roster card SHALL accept a request to open edit mode by itself. When the request is made, the card SHALL stay in its collapsed summary state for a short moment and then expand into edit mode with the same transition as the edit toggle. A request withdrawn before that moment ends SHALL NOT expand the card. Once the user collapses the card by hand, a standing request SHALL NOT reopen it.

#### Scenario: Collapsed first, then expanded

- **WHEN** a card is rendered with the open-edit request set
- **THEN** it shows the collapsed summary, and after the delay it is in edit mode with the edit toggle reading "Done editing"

#### Scenario: Request withdrawn early

- **WHEN** the request is cleared before the delay has passed
- **THEN** the card stays collapsed

#### Scenario: Manual collapse sticks

- **WHEN** the user collapses a card that was opened by a request still in place
- **THEN** the card stays collapsed
