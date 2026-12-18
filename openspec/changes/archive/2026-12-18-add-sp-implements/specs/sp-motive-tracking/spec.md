# Spec Delta

## MODIFIED Requirements

### Requirement: Motive summary line and edit sections

The collapsed card SHALL show one Motive summary line, the first of its summary lines, as text with no Motive icon: name, level, rank and the match badge, or a dimmed dash when no Motive is equipped. The expanded card SHALL present a **Motive** section (picker, level slider, rank control) followed by a **Preferred Motives** section (ranked list), after the Level, Psyche, and Avatar sections and before the Implements group. Both editors SHALL live in the shared Game Card Shell's edit body, hidden (`aria-hidden`) while the card is collapsed.

#### Scenario: Summary with Motive equipped

- **WHEN** a character has a Motive equipped at level 80, rank 2
- **THEN** the collapsed card shows `{name} · Lv 80 · R2` on the summary line

#### Scenario: Summary without Motive

- **WHEN** a character has no Motive equipped
- **THEN** the summary line renders a dimmed dash and no match badge

#### Scenario: Editors only in edit mode

- **WHEN** the card is collapsed
- **THEN** the Motive picker and the preferred-Motives list sit in the shell's edit body, which is collapsed and marked `aria-hidden`; both are shown when the card is expanded

#### Scenario: Section order

- **WHEN** the card is expanded
- **THEN** the Motive section follows the Level, Psyche, and (when present) Avatar sections, the Preferred Motives section follows it, and the Implements group comes last
