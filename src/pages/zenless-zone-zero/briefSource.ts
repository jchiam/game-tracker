import { cachedLive, defineBriefSource, liveQuery, prefetchBoth } from '@/lib/briefSource';
import {
  prefetchRoster,
  readCachedRoster,
  rosterQuery,
} from '@/services/zenless-zone-zero/agentService';
import {
  partiesQuery,
  prefetchParties,
  readCachedParties,
} from '@/services/zenless-zone-zero/partyService';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: ZZZ_PRIORITY_CONFIG,
  roster: liveQuery(rosterQuery),
  parties: partiesQuery,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
