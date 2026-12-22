import { cachedLive, defineBriefSource, liveQuery, prefetchBoth } from '@/lib/briefSource';
import {
  prefetchRoster,
  readCachedRoster,
  rosterQuery,
} from '@/services/honkai-star-rail/characterService';
import {
  partiesQuery,
  prefetchParties,
  readCachedParties,
} from '@/services/honkai-star-rail/partyService';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: HSR_PRIORITY_CONFIG,
  roster: liveQuery(rosterQuery),
  parties: partiesQuery,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
