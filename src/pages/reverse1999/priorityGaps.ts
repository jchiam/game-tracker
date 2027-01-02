import type { R1999TrackedArcanist } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { R1999_COMPLETION_PARTS } from '@/pages/reverse1999/completionWeights';
import { equipGap, levelGap, type GapRule } from '@/utils/buildPriority';
import {
  R1999_MAX_EUPHORIA,
  R1999_MAX_LEVEL,
  R1999_PSYCHUBE_MAX_AMPLIFICATION,
  R1999_PSYCHUBE_MAX_LEVEL,
  R1999_RESONANCE_TARGET,
} from '@/hooks/reverse1999/arcanistLimits';
import { getMugshotUrl } from '@/lib/imagekit';

/**
 * Reverse: 1999 Gap Rules. Portrait is raised by duplicate copies, so it gets
 * no rule. Psychube amplification gets one, because it can be raised to its
 * maximum without pulling for copies. Resonance closes at the
 * recommended stop (`R1999_RESONANCE_TARGET`), not the game's maximum, and
 * euphoria applies only to arcanists that have it.
 */
export const R1999_GAP_RULES: GapRule<R1999TrackedArcanist>[] = [
  levelGap('level', 'Lv', (a) => a.level, R1999_MAX_LEVEL),
  levelGap('resonance', 'Resonance', (a) => a.resonanceLevel, R1999_RESONANCE_TARGET),
  levelGap(
    'euphoria',
    'Euphoria',
    (a) => a.euphoriaStage,
    R1999_MAX_EUPHORIA,
    (a) => a.hasEuphoria,
  ),
  equipGap('psychube', 'No Psychube', (a) => a.psychubeName !== null),
  levelGap(
    'psychubeLevel',
    'Psychube Lv',
    (a) => a.psychubeLevel,
    R1999_PSYCHUBE_MAX_LEVEL,
    (a) => a.psychubeName !== null,
  ),
  levelGap(
    'psychubeAmplification',
    'Amplify',
    (a) => a.psychubeAmplification,
    R1999_PSYCHUBE_MAX_AMPLIFICATION,
    (a) => a.psychubeName !== null,
  ),
];

export const R1999_PRIORITY_CONFIG: PriorityViewConfig<R1999TrackedArcanist> = {
  rules: R1999_GAP_RULES,
  completion: R1999_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['resonance', 'euphoria'],
    level: (e) => e.level,
  },
  resolveImage: (a) => getMugshotUrl(a.imageUrl),
  nouns: { partiesLower: 'lineups', partiesTab: 'Lineups' },
};
