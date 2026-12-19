import type { CznTrackedCombatant } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { equipGap, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import {
  CZN_BASE_LEVEL_CAP,
  CZN_PARTNER_MAX_LEVEL,
} from '@/hooks/chaos-zero-nightmare/combatantLimits';
import { calculateCznBuildScore } from '@/utils/cznBuildScore';
import { getCznCombatantFaceUrl } from '@/lib/imagekit';

/**
 * Chaos Zero Nightmare Gap Rules. Manifest Ego (combatant and Partner) is
 * raised by duplicate copies, so neither gets a rule. The level gap closes at
 * the base cap — see `CZN_BASE_LEVEL_CAP`.
 */
export const CZN_GAP_RULES: GapRule<CznTrackedCombatant>[] = [
  levelGap('level', 'Lv', (c) => c.level, CZN_BASE_LEVEL_CAP),
  flagGap('potential', 'Potential', (c) => c.potentialAttained),
  equipGap('partner', 'No Partner', (c) => c.partnerId !== null),
  levelGap(
    'partnerLevel',
    'Partner Lv',
    (c) => c.partnerLevel,
    CZN_PARTNER_MAX_LEVEL,
    (c) => c.partnerId !== null,
  ),
  scoreGap('fragments', 'Fragments', calculateCznBuildScore),
];

export const CZN_PRIORITY_CONFIG: PriorityViewConfig<CznTrackedCombatant> = {
  rules: CZN_GAP_RULES,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['potential', 'fragments'],
    level: (e) => e.level,
    score: calculateCznBuildScore,
  },
  resolveImage: (c) => getCznCombatantFaceUrl(c.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
