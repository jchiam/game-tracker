import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadArcanistsFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/reverse1999/arcanistService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/reverse1999/partyService';
import { R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: R1999_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadArcanistsFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
