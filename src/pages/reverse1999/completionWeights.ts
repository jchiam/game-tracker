import type { R1999TrackedArcanist } from '@/types';
import {
  R1999_MAX_EUPHORIA,
  R1999_MAX_LEVEL,
  R1999_PSYCHUBE_MAX_LEVEL,
  R1999_RESONANCE_TARGET,
} from '@/hooks/reverse1999/arcanistLimits';
import { ladderProgress, type CompletionPart } from '@/utils/completion';

/**
 * Reverse: 1999 completion parts. Resonance is full at the recommended stop.
 * Portrait and psychube amplification are duplicate ranks and never count.
 */
export const R1999_COMPLETION_PARTS: CompletionPart<R1999TrackedArcanist>[] = [
  { id: 'level', weight: 35, value: (a) => ladderProgress(a.level, 1, R1999_MAX_LEVEL) },
  {
    id: 'resonance',
    weight: 30,
    value: (a) => ladderProgress(a.resonanceLevel, 0, R1999_RESONANCE_TARGET),
  },
  {
    id: 'euphoria',
    weight: 10,
    value: (a) => ladderProgress(a.euphoriaStage, 0, R1999_MAX_EUPHORIA),
    applies: (a) => a.hasEuphoria,
  },
  { id: 'psychube', weight: 5, value: (a) => Number(a.psychubeName !== null) },
  {
    id: 'psychubeLevel',
    weight: 20,
    value: (a) =>
      a.psychubeName ? ladderProgress(a.psychubeLevel, 1, R1999_PSYCHUBE_MAX_LEVEL) : 0,
  },
];
