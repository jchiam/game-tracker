// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Character level cap. */
export const N2E_MAX_LEVEL = 90;
/** Arc level cap. */
export const N2E_ARC_MAX_LEVEL = 80;
/** Cartridge level cap. */
export const N2E_CARTRIDGE_MAX_LEVEL = 20;
