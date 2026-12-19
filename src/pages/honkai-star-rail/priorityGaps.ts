import type { HsrTrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { equipGap, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import { HSR_LIGHT_CONE_MAX_LEVEL, HSR_MAX_LEVEL } from '@/hooks/honkai-star-rail/characterLimits';
import { calculateBuildScore } from '@/utils/buildScore';
import { getMugshotUrl } from '@/lib/imagekit';

/**
 * Honkai Star Rail Gap Rules. Light Cone superimposition is raised by
 * duplicate copies, so it gets no rule.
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
  scoreGap('relics', 'Relics', calculateBuildScore),
];

export const HSR_PRIORITY_CONFIG: PriorityViewConfig<HsrTrackedCharacter> = {
  rules: HSR_GAP_RULES,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['traces', 'relics'],
    level: (e) => e.level,
    score: calculateBuildScore,
  },
  resolveImage: (c) => getMugshotUrl(c.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
