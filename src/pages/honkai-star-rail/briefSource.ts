import { defineBriefSource } from '@/lib/briefSource';
import { loadCharactersFromDB } from '@/services/honkai-star-rail/characterService';
import { loadParties } from '@/services/honkai-star-rail/partyService';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: HSR_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCharactersFromDB(userId)).live,
  loadParties,
});
