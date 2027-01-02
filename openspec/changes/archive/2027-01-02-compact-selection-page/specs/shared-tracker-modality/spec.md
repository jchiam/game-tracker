# Spec Delta

## MODIFIED Requirements

### Requirement: Home page renders one section per populated modality

`SelectionPage` SHALL render, for each group returned by `gamesByModality()`, a `section.selection-section` containing a `.selection-section-header` (an `h2.selection-section-title` with the modality title and a `p.selection-section-subtitle` with the subtitle) followed by a `.selection-grid` of that modality's game cards. The page hero SHALL be tracker-neutral: title "Your Trackers", subtitle "Pick something to track." Card content, the sign-in redirect on click, the "Requires Login" badge, and the auth-loading state are unchanged. At viewports 640px wide or narrower, `selection-page-layout` governs which of these elements are visible.

#### Scenario: Two populated modalities render two sections

- **WHEN** the selection page renders with `roster` and `collection` games registered and a session present
- **THEN** it renders a "Live-Service Rosters" section containing the roster cards and a "Collections" section containing the collection card, in that order

#### Scenario: Section headings are level-two headings

- **WHEN** the selection page renders
- **THEN** the page has exactly one `h1` (the hero title) and one `h2` per rendered modality section, each `h2` text equal to the modality title

#### Scenario: Card click behaviour unchanged across sections

- **WHEN** a signed-out user clicks a card in any section
- **THEN** `signInWithGoogle` is called with that game's `path`, exactly as before sectioning
