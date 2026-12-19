/**
 * Widest viewport, in CSS pixels, that renders the compact roster
 * (`shared-compact-roster`): roster-modality pages show tiles and a card sheet
 * instead of the full card grid at or below this width. Matches the 640px
 * media queries already used by the Grind Brief and the Priority view.
 */
export const COMPACT_ROSTER_MAX_WIDTH = 640;

/** Media query for the compact roster, built from `COMPACT_ROSTER_MAX_WIDTH`. */
export const COMPACT_ROSTER_QUERY = `(max-width: ${COMPACT_ROSTER_MAX_WIDTH}px)`;
