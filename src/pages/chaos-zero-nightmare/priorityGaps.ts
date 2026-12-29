import type { CznTrackedCombatant } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { CZN_COMPLETION_PARTS } from '@/pages/chaos-zero-nightmare/completionWeights';
import { equipGap, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import {
  CZN_BASE_LEVEL_CAP,
  CZN_PARTNER_MAX_LEVEL,
} from '@/hooks/chaos-zero-nightmare/combatantLimits';
import { calculateCznBuildScore } from '@/utils/cznBuildScore';
import { calculateFragmentScore } from '@/utils/fragmentScoring';
import { CZN_FRAGMENT_SLOTS } from '@/data/chaos-zero-nightmare/fragments';
import { getCznCombatantFaceUrl } from '@/lib/imagekit';

const filledFragmentCount = (c: CznTrackedCombatant) =>
  CZN_FRAGMENT_SLOTS.filter((slot) => c.fragments[slot] != null).length;

/**
 * Chaos Zero Nightmare Gap Rules. Manifest Ego (combatant and Partner) is
 * raised by duplicate copies, so neither gets a rule. The level gap closes at
 * the base cap — see `CZN_BASE_LEVEL_CAP`. The fragment score rule reads
 * fragments alone; the card badge and tile grade read the blended build score.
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
  levelGap('fragmentSlots', 'Fragments', filledFragmentCount, CZN_FRAGMENT_SLOTS.length),
  scoreGap('fragments', 'Fragments', calculateFragmentScore),
];

export const CZN_PRIORITY_CONFIG: PriorityViewConfig<CznTrackedCombatant> = {
  rules: CZN_GAP_RULES,
  completion: CZN_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['potential', 'fragmentSlots', 'fragments'],
    level: (e) => e.level,
    score: calculateCznBuildScore,
  },
  resolveImage: (c) => getCznCombatantFaceUrl(c.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
