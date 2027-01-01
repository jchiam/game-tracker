import type { HsrTrackedCharacter } from '@/types';
import { HSR_LIGHT_CONE_MAX_LEVEL, HSR_MAX_LEVEL } from '@/hooks/honkai-star-rail/characterLimits';
import { gearProgress, ladderProgress, type CompletionPart } from '@/utils/completion';
import { coneTerm } from '@/utils/buildScore';
import { calculateRelicScore, hasRelicPreferences } from '@/utils/relicScoring';

/** Honkai: Star Rail completion parts. Eidolons and Superimposition are duplicate ranks and never count. */
export const HSR_COMPLETION_PARTS: CompletionPart<HsrTrackedCharacter>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 20,
    value: (c) => ladderProgress(c.level, 1, HSR_MAX_LEVEL),
  },
  { id: 'traces', label: 'Traces', weight: 20, value: (c) => Number(c.tracesAttained) },
  {
    id: 'lightConeLevel',
    label: 'Light Cone level',
    weight: 10,
    value: (c) =>
      c.lightConeId ? ladderProgress(c.lightConeLevel, 1, HSR_LIGHT_CONE_MAX_LEVEL) : 0,
  },
  {
    id: 'lightConeMatch',
    label: 'Light Cone match',
    weight: 12.5,
    value: coneTerm,
    target: { name: 'Light Cone', isSet: (c) => c.lightConePreferences.length > 0 },
  },
  {
    id: 'relicScore',
    label: 'Relic score',
    weight: 37.5,
    value: (c) => gearProgress(calculateRelicScore(c)),
    target: { name: 'relic', isSet: (c) => hasRelicPreferences(c.buildPreferences) },
  },
];
