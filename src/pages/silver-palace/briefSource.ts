import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadCharactersFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/silver-palace/characterService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/silver-palace/partyService';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: SP_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCharactersFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
