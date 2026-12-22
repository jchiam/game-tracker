import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadCharactersFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/neverness-to-everness/characterService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/neverness-to-everness/partyService';
import { N2E_PRIORITY_CONFIG } from '@/pages/neverness-to-everness/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: N2E_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCharactersFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
