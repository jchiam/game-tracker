import { defineBriefSource } from '@/lib/briefSource';
import { loadCharactersFromDB } from '@/services/silver-palace/characterService';
import { loadParties } from '@/services/silver-palace/partyService';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: SP_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCharactersFromDB(userId)).live,
  loadParties,
});
