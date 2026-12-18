// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Agent level cap (live cap). */
export const ZZZ_MAX_LEVEL = 60;
/** Core Skill rungs: 0 unenhanced, 1–6 shown as A–F. */
export const ZZZ_MAX_CORE_SKILL = 6;
/** Skill progress rungs: 1 base cap (pass-gated), 2 pass-maxed. */
export const ZZZ_MAX_SKILL_PROGRESS = 2;
/** W-Engine level cap. */
export const ZZZ_WENGINE_MAX_LEVEL = 60;
