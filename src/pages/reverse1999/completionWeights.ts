import type { R1999TrackedArcanist } from '@/types';
import {
  R1999_MAX_EUPHORIA,
  R1999_MAX_LEVEL,
  R1999_PSYCHUBE_MAX_AMPLIFICATION,
  R1999_PSYCHUBE_MAX_LEVEL,
  R1999_RESONANCE_TARGET,
} from '@/hooks/reverse1999/arcanistLimits';
import { ladderProgress, type CompletionPart } from '@/utils/completion';
import { rankTerm } from '@/utils/rankTerm';
import { resolvePsychubeRank } from '@/pages/reverse1999/components/psychubeMatch';

/**
 * Reverse: 1999 completion parts. Resonance is full at the recommended stop.
 * Portrait is a duplicate rank and never counts. Psychube amplification does,
 * because it can be raised to its maximum without pulling for copies.
 */
export const R1999_COMPLETION_PARTS: CompletionPart<R1999TrackedArcanist>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 35,
    value: (a) => ladderProgress(a.level, 1, R1999_MAX_LEVEL),
  },
  {
    id: 'resonance',
    label: 'Resonance',
    weight: 30,
    value: (a) => ladderProgress(a.resonanceLevel, 0, R1999_RESONANCE_TARGET),
  },
  {
    id: 'euphoria',
    label: 'Euphoria',
    weight: 10,
    value: (a) => ladderProgress(a.euphoriaStage, 0, R1999_MAX_EUPHORIA),
    applies: (a) => a.hasEuphoria,
  },
  {
    id: 'psychubeLevel',
    label: 'Psychube level',
    weight: 10,
    value: (a) =>
      a.psychubeName ? ladderProgress(a.psychubeLevel, 1, R1999_PSYCHUBE_MAX_LEVEL) : 0,
  },
  {
    id: 'psychubeMatch',
    label: 'Psychube match',
    weight: 10,
    value: (a) => rankTerm(resolvePsychubeRank(a.psychubeName, a.psychubePreferences) ?? -1),
    target: { name: 'Psychube', isSet: (a) => a.psychubePreferences.length > 0 },
  },
  {
    id: 'psychubeAmplification',
    label: 'Psychube amplification',
    weight: 5,
    value: (a) =>
      a.psychubeName
        ? ladderProgress(a.psychubeAmplification, 1, R1999_PSYCHUBE_MAX_AMPLIFICATION)
        : 0,
  },
];
