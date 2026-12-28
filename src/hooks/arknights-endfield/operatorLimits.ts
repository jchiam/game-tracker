// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Operator level cap. */
export const AE_MAX_LEVEL = 90;
/** Highest Potential (shown as P0–P5), raised by duplicate copies; stored as `phase`. */
export const AE_MAX_PHASE = 5;
/** Weapon level cap. */
export const AE_WEAPON_MAX_LEVEL = 90;
