import type { ZzzTrackedAgent } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { ZZZ_COMPLETION_PARTS } from '@/pages/zenless-zone-zero/completionWeights';
import { equipGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import {
  ZZZ_MAX_CORE_SKILL,
  ZZZ_MAX_LEVEL,
  ZZZ_MAX_SKILL_PROGRESS,
  ZZZ_WENGINE_MAX_LEVEL,
} from '@/hooks/zenless-zone-zero/agentLimits';
import { calculateZzzBuildScore } from '@/utils/zzzBuildScore';
import { calculateDiscScore } from '@/utils/discScoring';
import { ZZZ_DISC_SLOTS } from '@/data/zenless-zone-zero/discs';
import { getZzzAgentMugshotUrl } from '@/lib/imagekit';
import { namedGateIcon } from '@/lib/gateItems';
import { GATE_ITEMS } from '@/pages/zenless-zone-zero/gateItems';
import { getCoreSkillLetter } from '@/pages/zenless-zone-zero/components/agentBadges';

/** Skill-progress rung at the base cap, waiting on Hamster Cage Passes. */
const PASS_GATED = 1;
const PASS_ICON = namedGateIcon(GATE_ITEMS.hamsterCagePass);

const filledDiscCount = (a: ZzzTrackedAgent) =>
  ZZZ_DISC_SLOTS.filter((slot) => a.discs[slot] != null).length;

/**
 * Zenless Zone Zero Gap Rules. Mindscape and W-Engine phase are raised by
 * duplicate copies, so neither gets a rule. The pass-gated skill rung is a
 * gap and carries the Hamster Cage Pass icon. The disc score rule reads discs
 * alone; the card badge and tile grade read the blended build score.
 */
export const ZZZ_GAP_RULES: GapRule<ZzzTrackedAgent>[] = [
  levelGap('level', 'Lv', (a) => a.level, ZZZ_MAX_LEVEL),
  {
    id: 'coreSkill',
    isOpen: (a) => a.coreSkill < ZZZ_MAX_CORE_SKILL,
    label: (a) => `Core ${getCoreSkillLetter(a.coreSkill)}`,
  },
  {
    id: 'skills',
    isOpen: (a) => a.skillProgress < ZZZ_MAX_SKILL_PROGRESS,
    label: (a) => (a.skillProgress === PASS_GATED ? 'Skills gated' : 'Skills'),
    icon: (a) => (a.skillProgress === PASS_GATED ? PASS_ICON : undefined),
  },
  equipGap('wEngine', 'No W-Engine', (a) => a.wEngineId !== null),
  levelGap(
    'wEngineLevel',
    'W-Engine Lv',
    (a) => a.wEngineLevel,
    ZZZ_WENGINE_MAX_LEVEL,
    (a) => a.wEngineId !== null,
  ),
  levelGap('discSlots', 'Discs', filledDiscCount, ZZZ_DISC_SLOTS.length),
  scoreGap('discs', 'Discs', calculateDiscScore),
];

export const ZZZ_PRIORITY_CONFIG: PriorityViewConfig<ZzzTrackedAgent> = {
  rules: ZZZ_GAP_RULES,
  completion: ZZZ_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['skills', 'coreSkill', 'discSlots', 'discs'],
    level: (e) => e.level,
    score: calculateZzzBuildScore,
  },
  resolveImage: (a) => getZzzAgentMugshotUrl(a.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
