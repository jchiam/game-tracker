import type { P5xTrackedThief } from '@/types';
import {
  P5X_MAX_CORE_PROGRESS,
  P5X_WEAPON_MAX_LEVEL,
} from '@/hooks/persona-5-phantom-x/thiefLimits';
import { gearProgress, ladderProgress, type CompletionPart } from '@/utils/completion';
import { p5xLevelCap } from '@/utils/p5xLevelCap';
import { calculateRevelationScore, hasRevelationPreferences } from '@/utils/revelationScoring';

/** Share earned at each skill-progress rung; the last waits on Everlasting Incense. */
const SKILL_SHARES = [0, 0.75, 1];
/** Share earned at each Mindscape rung; the last waits on a Venus Gem. */
const MINDSCAPE_SHARES = [0, 0.4, 0.8, 1];

/**
 * The highest cap the thief can reach, not the live one: a target that rose
 * with Mindscape Core progress would make completion fall as the Core improves.
 */
const highestLevelCap = ({ hasMindscapeCore }: P5xTrackedThief) =>
  p5xLevelCap({ hasMindscapeCore, mindscapeCoreProgress: P5X_MAX_CORE_PROGRESS });

/**
 * Persona 5: The Phantom X completion parts. Awareness, weapon forge, and
 * weapon rarity are duplicate ranks and never count.
 */
export const P5X_COMPLETION_PARTS: CompletionPart<P5xTrackedThief>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 20,
    value: (t) => ladderProgress(t.level, 1, highestLevelCap(t)),
  },
  { id: 'skills', label: 'Skills', weight: 20, value: (t) => SKILL_SHARES[t.skillProgress] },
  {
    id: 'mindscape',
    label: 'Mindscape',
    weight: 15,
    value: (t) => MINDSCAPE_SHARES[t.mindscapeProgress],
  },
  {
    id: 'mindscapeCore',
    label: 'Mindscape Core',
    weight: 10,
    value: (t) => ladderProgress(t.mindscapeCoreProgress, 0, P5X_MAX_CORE_PROGRESS),
    applies: (t) => t.hasMindscapeCore,
  },
  {
    id: 'weaponLevel',
    label: 'Weapon level',
    weight: 10,
    value: (t) => ladderProgress(t.weaponLevel, 1, P5X_WEAPON_MAX_LEVEL),
  },
  {
    id: 'revelationScore',
    label: 'Revelation score',
    weight: 25,
    value: (t) => gearProgress(calculateRevelationScore(t)),
    target: {
      name: 'Revelation',
      isSet: (t) => hasRevelationPreferences(t.revelationPreferences),
    },
  },
];
