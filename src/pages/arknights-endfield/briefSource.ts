import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadOperatorsFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/arknights-endfield/operatorService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/arknights-endfield/partyService';
import { AE_PRIORITY_CONFIG } from '@/pages/arknights-endfield/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: AE_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadOperatorsFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
