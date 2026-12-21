// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Skill progress rungs: 1 incense cap (rose-gated), 2 rose-maxed. */
export const P5X_MAX_SKILL_PROGRESS = 2;
/** Mindscape progress rungs: 1 Outer, 2 Inner common nodes (Venus-gated), 3 whole tree. */
export const P5X_MAX_MINDSCAPE_PROGRESS = 3;
/** Rung at which Inner Mindscape waits on a Venus Gem. */
export const P5X_MINDSCAPE_VENUS_GATED = 2;
/** Mindscape Core stages: 1 Strengthen Mindscape … 5 Enhance Attribute 2 (Add Skill not yet tracked). */
export const P5X_MAX_CORE_PROGRESS = 5;
/** Weapon level cap. */
export const P5X_WEAPON_MAX_LEVEL = 80;
