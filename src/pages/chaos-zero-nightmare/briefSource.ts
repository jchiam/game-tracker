import { defineBriefSource } from '@/lib/briefSource';
import { loadCombatantsFromDB } from '@/services/chaos-zero-nightmare/combatantService';
import { loadParties } from '@/services/chaos-zero-nightmare/partyService';
import { CZN_PRIORITY_CONFIG } from '@/pages/chaos-zero-nightmare/priorityGaps';

/** Grind Dashboard source (`shared-game-registry`): loaded lazily from `GAMES`. */
export const briefSource = defineBriefSource({
  config: CZN_PRIORITY_CONFIG,
  loadRoster: async (userId) => (await loadCombatantsFromDB(userId)).live,
  loadParties,
});
