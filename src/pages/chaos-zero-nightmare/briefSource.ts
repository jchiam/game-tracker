import { cachedLive, defineBriefSource, prefetchBoth } from '@/lib/briefSource';
import {
  loadCombatantsFromDB,
  prefetchRoster,
  readCachedRoster,
} from '@/services/chaos-zero-nightmare/combatantService';
import {
  loadParties,
  prefetchParties,
  readCachedParties,
} from '@/services/chaos-zero-nightmare/partyService';
import { CZN_PRIORITY_CONFIG } from '@/pages/chaos-zero-nightmare/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: CZN_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCombatantsFromDB(userId)).live,
  loadParties,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
