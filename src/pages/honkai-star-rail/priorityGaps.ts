import type { HsrTrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { HSR_COMPLETION_PARTS } from '@/pages/honkai-star-rail/completionWeights';
import { equipGap, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import { HSR_LIGHT_CONE_MAX_LEVEL, HSR_MAX_LEVEL } from '@/hooks/honkai-star-rail/characterLimits';
import { calculateBuildScore } from '@/utils/buildScore';
import { calculateRelicScore } from '@/utils/relicScoring';
import { getMugshotUrl } from '@/lib/imagekit';

const RELIC_SLOTS = ['head', 'hands', 'body', 'feet', 'sphere', 'rope'] as const;

/** Slots holding a relic, counted as the card's `Relics n/6` chip does. */
const filledRelicCount = (c: HsrTrackedCharacter) =>
  RELIC_SLOTS.filter((slot) => c.relics[slot]?.setId).length;

/**
 * Honkai Star Rail Gap Rules. Eidolons and Light Cone superimposition are
 * raised by duplicate copies, so they get no rule. The relic score rule reads
 * relics alone; the card badge and tile grade read the blended build score.
 */
export const HSR_GAP_RULES: GapRule<HsrTrackedCharacter>[] = [
  levelGap('level', 'Lv', (c) => c.level, HSR_MAX_LEVEL),
  flagGap('traces', 'Traces', (c) => c.tracesAttained),
  equipGap('lightCone', 'No Light Cone', (c) => c.lightConeId !== null),
  levelGap(
    'lightConeLevel',
    'Cone Lv',
    (c) => c.lightConeLevel,
    HSR_LIGHT_CONE_MAX_LEVEL,
    (c) => c.lightConeId !== null,
  ),
  levelGap('relicSlots', 'Relics', filledRelicCount, RELIC_SLOTS.length),
  scoreGap('relics', 'Relics', calculateRelicScore),
];

export const HSR_PRIORITY_CONFIG: PriorityViewConfig<HsrTrackedCharacter> = {
  rules: HSR_GAP_RULES,
  completion: HSR_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['traces', 'relicSlots', 'relics'],
    level: (e) => e.level,
    score: calculateBuildScore,
  },
  resolveImage: (c) => getMugshotUrl(c.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
