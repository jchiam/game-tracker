import type { SpTrackedCharacter } from '@/types';
import { SP_IMPLEMENT_SLOTS } from '@/data/silver-palace/implements';
import { SP_MAX_LEVEL, SP_MOTIVE_MAX_LEVEL } from '@/hooks/silver-palace/characterLimits';
import {
  filledImplementCount,
  resolveImplementMatch,
} from '@/pages/silver-palace/components/implementMatch';
import { ladderProgress, type CompletionPart } from '@/utils/completion';

/** Share earned at each Method-progress rung; the last waits on rare items. */
const METHOD_SHARES = [0, 0.8, 1];

/** Share for a complete #1 and #2 set; any lower preferred set earns `LOWER_SET_SHARE`. */
const SET_SHARES = [1, 0.75];
/**
 * Also the ceiling of an incomplete set, so completing a lower choice never
 * loses points.
 */
const LOWER_SET_SHARE = 0.5;

function setMatch(character: SpTrackedCharacter): number {
  const match = resolveImplementMatch(character);
  switch (match?.kind) {
    case 'rank':
      return SET_SHARES[match.rank] ?? LOWER_SET_SHARE;
    case 'partial':
      return LOWER_SET_SHARE * (match.filled / SP_IMPLEMENT_SLOTS.length);
    default:
      return 0;
  }
}

/** Silver Palace completion parts. Psyche and Motive rank are duplicate ranks and never count. */
export const SP_COMPLETION_PARTS: CompletionPart<SpTrackedCharacter>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 30,
    value: (c) => ladderProgress(c.level, 1, SP_MAX_LEVEL),
  },
  { id: 'methods', label: 'Methods', weight: 15, value: (c) => METHOD_SHARES[c.methodProgress] },
  { id: 'motive', label: 'Motive equipped', weight: 5, value: (c) => Number(c.motiveId !== null) },
  {
    id: 'motiveLevel',
    label: 'Motive level',
    weight: 15,
    value: (c) => (c.motiveId ? ladderProgress(c.motiveLevel, 1, SP_MOTIVE_MAX_LEVEL) : 0),
  },
  {
    id: 'implementSlots',
    label: 'Implements equipped',
    weight: 15,
    value: (c) => filledImplementCount(c) / SP_IMPLEMENT_SLOTS.length,
  },
  {
    id: 'implementSet',
    label: 'Implement set',
    weight: 20,
    value: setMatch,
    target: { name: 'Implement set', isSet: (c) => c.implementSetPreferences.length > 0 },
  },
];
