import type { CznTrackedCombatant } from '@/types';
import {
  CZN_BASE_LEVEL_CAP,
  CZN_PARTNER_MAX_LEVEL,
} from '@/hooks/chaos-zero-nightmare/combatantLimits';
import { gearProgress, ladderProgress, type CompletionPart } from '@/utils/completion';
import { partnerTerm } from '@/utils/cznBuildScore';
import { calculateFragmentScore, hasFragmentPreferences } from '@/utils/fragmentScoring';

/**
 * Chaos Zero Nightmare completion parts. Level is full at the base cap, as in
 * the gap rules. Manifest Ego, the combatant's and the Partner's, is a
 * duplicate rank and never counts.
 */
export const CZN_COMPLETION_PARTS: CompletionPart<CznTrackedCombatant>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 20,
    value: (c) => ladderProgress(c.level, 1, CZN_BASE_LEVEL_CAP),
  },
  { id: 'potential', label: 'Potential', weight: 15, value: (c) => Number(c.potentialAttained) },
  {
    id: 'partnerLevel',
    label: 'Partner level',
    weight: 15,
    value: (c) => (c.partnerId ? ladderProgress(c.partnerLevel, 1, CZN_PARTNER_MAX_LEVEL) : 0),
  },
  {
    id: 'partnerMatch',
    label: 'Partner match',
    weight: 10,
    value: partnerTerm,
    target: { name: 'Partner', isSet: (c) => c.partnerPreferences.length > 0 },
  },
  {
    id: 'fragmentScore',
    label: 'Fragment score',
    weight: 40,
    value: (c) => gearProgress(calculateFragmentScore(c)),
    target: {
      name: 'Memory Fragment',
      isSet: (c) => hasFragmentPreferences(c.fragmentPreferences),
    },
  },
];
