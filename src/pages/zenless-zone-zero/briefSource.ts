import { defineBriefSource } from '@/lib/briefSource';
import { loadAgentsFromDB } from '@/services/zenless-zone-zero/agentService';
import { loadParties } from '@/services/zenless-zone-zero/partyService';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: ZZZ_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadAgentsFromDB(userId)).live,
  loadParties,
});
