import { cachedLive, defineBriefSource, liveQuery, prefetchBoth } from '@/lib/briefSource';
import {
  prefetchRoster,
  readCachedRoster,
  rosterQuery,
} from '@/services/neverness-to-everness/characterService';
import {
  partiesQuery,
  prefetchParties,
  readCachedParties,
} from '@/services/neverness-to-everness/partyService';
import { N2E_PRIORITY_CONFIG } from '@/pages/neverness-to-everness/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: N2E_PRIORITY_CONFIG,
  roster: liveQuery(rosterQuery),
  parties: partiesQuery,
  readCachedRoster: (userId) => cachedLive(readCachedRoster(userId)),
  readCachedParties,
  prefetch: (userId) => prefetchBoth(prefetchRoster, prefetchParties, userId),
});
