import { defineBriefSource } from '@/lib/briefSource';
import { loadThievesFromDB } from '@/services/persona-5-phantom-x/thiefService';
import { loadParties } from '@/services/persona-5-phantom-x/partyService';
import { P5X_PRIORITY_CONFIG } from '@/pages/persona-5-phantom-x/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: P5X_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadThievesFromDB(userId)).live,
  loadParties,
});
