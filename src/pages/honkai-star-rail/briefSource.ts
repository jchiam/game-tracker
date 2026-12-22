import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadCharactersFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/honkai-star-rail/characterService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/honkai-star-rail/partyService';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: HSR_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCharactersFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
