// Tracked-field bounds shared by the hook (clamping), the card (slider /
// rung controls), and the Build Priority gap rules. Kept free of service
// imports so component tests never pull the Supabase client in through the
// hook module.

/** Arcanist level cap. */
export const R1999_MAX_LEVEL = 60;
/** Highest resonance level the game allows. */
export const R1999_MAX_RESONANCE = 15;
/**
 * Resonance level the Build Priority treats as finished: the recommended
 * stop, where the 7x7 grid is complete.
 */
export const R1999_RESONANCE_TARGET = 10;
/** Highest euphoria stage. */
export const R1999_MAX_EUPHORIA = 4;
/** Psychube level cap. */
export const R1999_PSYCHUBE_MAX_LEVEL = 60;
/** Highest psychube Amplification; the lowest, unamplified, is 1. */
export const R1999_PSYCHUBE_MAX_AMPLIFICATION = 5;
