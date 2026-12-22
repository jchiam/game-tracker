import { cachedLive, defineBriefSource, liveQuery, prefetchBoth } from '@/lib/briefSource';
import {
  prefetchRoster,
  readCachedRoster,
  rosterQuery,
} from '@/services/silver-palace/characterService';
import {
  partiesQuery,
  prefetchParties,
  readCachedParties,
} from '@/services/silver-palace/partyService';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: SP_PRIORITY_CONFIG,
  roster: liveQuery(rosterQuery),
  parties: partiesQuery,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
