# Spec Delta

## MODIFIED Requirements

### Requirement: Equipment Editor Shell composition

Every game's equipment editor modal SHALL be composed from the shared `EquipmentEditorShell` component (`src/components/`), which SHALL own the modal chrome, the two-tab scaffold (the game's equip tab label and the constant "Build Preferences" label via `.modal-tabs`/`.tab-btn`), the active-tab state (only the active tab's content rendered), the body wrapper, and the footer "Done" action. The shell SHALL also own scroll reset on tab navigation: whenever the active tab changes after initial mount, the body wrapper SHALL scroll to the top (an optional-chained `scrollTo` call so non-DOM test environments do not throw); the reset SHALL NOT fire on initial mount, so an anchor-slot scroll on modal open is preserved. Games SHALL supply only `title`, `equipTabLabel`, class names, the two tab bodies, an optional `equipFooterExtra` node, which the shell SHALL render before "Done" only while the Equip tab is active, and an optional `equipHeader` node, which the shell SHALL render between the tab bar and the scrolling body only while the Equip tab is active. Games SHALL NOT hand-write the modal/tab/footer scaffold or the tab-switch scroll reset.

#### Scenario: Shell owns the two-tab structure

- **WHEN** any game's equipment editor modal renders
- **THEN** the tab bar, active-tab switching, body wrapper, and Done footer come from `EquipmentEditorShell`, with the game contributing only its tab contents and labels

#### Scenario: Tab switch resets scroll to top

- **WHEN** the user navigates onto either tab from the other, in any game
- **THEN** the body wrapper is scrolled to the top

#### Scenario: No reset on initial mount

- **WHEN** the modal first mounts
- **THEN** the shell does not force the scroll position, so an anchor-slot scroll on open is preserved

#### Scenario: Footer extra only on the Equip tab

- **WHEN** a game supplies `equipFooterExtra` (e.g. the N2E "Un-equip Cartridge" button)
- **THEN** it renders before the "Done" action while the Equip tab is active and is absent on the Build Preferences tab

#### Scenario: Inactive tab unmounted

- **WHEN** the user switches tabs
- **THEN** the previously active tab's content is unmounted, matching the pre-shell conditional-render semantics

#### Scenario: Equip header stays above the scrolling body

- **WHEN** a game supplies `equipHeader` and the user scrolls the Equip tab
- **THEN** the header stays in place between the tab bar and the scrolling body, and it is absent on the Build Preferences tab
