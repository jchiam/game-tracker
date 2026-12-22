import { cachedLive, defineBriefSource, liveQuery, prefetchBoth } from '@/lib/briefSource';
import {
  prefetchRoster,
  readCachedRoster,
  rosterQuery,
} from '@/services/persona-5-phantom-x/thiefService';
import {
  partiesQuery,
  prefetchParties,
  readCachedParties,
} from '@/services/persona-5-phantom-x/partyService';
import { P5X_PRIORITY_CONFIG } from '@/pages/persona-5-phantom-x/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: P5X_PRIORITY_CONFIG,
  roster: liveQuery(rosterQuery),
  parties: partiesQuery,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
