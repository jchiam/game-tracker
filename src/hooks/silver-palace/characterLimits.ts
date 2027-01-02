// Tracked-field bounds shared by the hook (clamping) and the card (slider /
// rung controls). Kept free of service imports so component tests never pull
// the Supabase client in through the hook module.

/** Character level cap. Paired with the level DB CHECK. */
export const SP_MAX_LEVEL = 80;
/** Psyche ranks: 0 base, 1–6 duplicate unlocks (shown as P0–P6). */
export const SP_MAX_PSYCHE = 6;
/** Method-progress rungs: 0 below, 1 all at Lv 9 (gated), 2 all at Lv 10. Paired with the method_progress DB CHECK. */
export const SP_MAX_METHOD_PROGRESS = 2;
/** Motive level cap. Paired with the motive_level DB CHECK. */
export const SP_MOTIVE_MAX_LEVEL = 80;
/** Lowest Motive rank: one copy owned is rank 1 (shown as R1). */
export const SP_MOTIVE_MIN_RANK = 1;
/** Highest Motive rank (shown as R5). Paired with the motive_rank DB CHECK. */
export const SP_MOTIVE_MAX_RANK = 5;
