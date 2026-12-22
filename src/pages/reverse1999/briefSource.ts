import { defineBriefSource } from '@/lib/briefSource';
import { loadArcanistsFromDB } from '@/services/reverse1999/arcanistService';
import { loadParties } from '@/services/reverse1999/partyService';
import { R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: R1999_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadArcanistsFromDB(userId)).live,
  loadParties,
});
