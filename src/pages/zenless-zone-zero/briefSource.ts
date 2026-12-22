import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadAgentsFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/zenless-zone-zero/agentService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/zenless-zone-zero/partyService';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: ZZZ_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadAgentsFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
