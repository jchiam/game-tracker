// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Character level cap. */
export const HSR_MAX_LEVEL = 80;
/** Light Cone level cap. */
export const HSR_LIGHT_CONE_MAX_LEVEL = 80;
