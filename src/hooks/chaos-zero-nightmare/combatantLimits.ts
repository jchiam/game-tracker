// Tracked-field bounds shared by the hook (clamping) and the card (slider /
// rung controls). Kept free of service imports so component tests never pull
// the Supabase client in through the hook module.

/** End-game level cap: base 60 + 2 from Unconscious Awakening. Paired with the DB CHECK. */
export const CZN_MAX_LEVEL = 62;
/**
 * Level every combatant can reach without Unconscious Awakening. The Build
 * Priority level gap closes here: the last two levels are not tracked per
 * combatant, so they are never a todo.
 */
export const CZN_BASE_LEVEL_CAP = 60;
/** Manifest Ego ranks: 0 base, 1–6 dupe unlocks (shown as T0–T6). */
export const CZN_MAX_EGO = 6;
/** Partner level cap. Paired with the partner_level DB CHECK. */
export const CZN_PARTNER_MAX_LEVEL = 60;
/** Partner Manifest Ego ranks: 0 base, 1–4 dupe unlocks (shown as T0–T4). */
export const CZN_PARTNER_MAX_EGO = 4;
