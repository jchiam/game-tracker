import type { P5xTrackedThief } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { P5X_COMPLETION_PARTS } from '@/pages/persona-5-phantom-x/completionWeights';
import { levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import {
  P5X_MAX_CORE_PROGRESS,
  P5X_MAX_MINDSCAPE_PROGRESS,
  P5X_MAX_SKILL_PROGRESS,
  P5X_MINDSCAPE_VENUS_GATED,
  P5X_WEAPON_MAX_LEVEL,
} from '@/hooks/persona-5-phantom-x/thiefLimits';
import { p5xLevelCap } from '@/utils/p5xLevelCap';
import { countEquippedRevelations, REVELATION_SLOTS } from '@/data/persona-5-phantom-x/revelations';
import { calculateRevelationScore } from '@/utils/revelationScoring';
import { getMugshotUrl } from '@/lib/imagekit';
import { namedGateIcon } from '@/lib/gateItems';
import { GATE_ITEMS } from '@/pages/persona-5-phantom-x/gateItems';

/** Skill-progress rung at the incense cap, waiting on Everlasting Incense. */
const ROSE_GATED = 1;
const ROSE_ICON = namedGateIcon(GATE_ITEMS.everlastingIncense);
const VENUS_ICON = namedGateIcon(GATE_ITEMS.venusGem);

/**
 * Persona 5: The Phantom X Gap Rules. Awareness, weapon forge, and weapon
 * rarity are raised by duplicate copies, so none gets a rule. The level gap
 * follows the thief's live cap, the Mindscape Core rule applies only to
 * thieves that have one, and the two item-gated rungs are gaps that carry
 * their gate item's icon. Party persona slots are not tracked thieves and
 * never reach these rules.
 */
export const P5X_GAP_RULES: GapRule<P5xTrackedThief>[] = [
  levelGap(
    'level',
    'Lv',
    (t) => t.level,
    (t) => p5xLevelCap(t),
  ),
  {
    id: 'skills',
    isOpen: (t) => t.skillProgress < P5X_MAX_SKILL_PROGRESS,
    label: (t) => (t.skillProgress === ROSE_GATED ? 'Skills gated' : 'Skills'),
    icon: (t) => (t.skillProgress === ROSE_GATED ? ROSE_ICON : undefined),
  },
  {
    id: 'mindscape',
    isOpen: (t) => t.mindscapeProgress < P5X_MAX_MINDSCAPE_PROGRESS,
    label: (t) =>
      t.mindscapeProgress === P5X_MINDSCAPE_VENUS_GATED
        ? 'Mindscape gated'
        : t.mindscapeProgress === 0
          ? 'Mindscape'
          : 'Inner Mindscape',
    icon: (t) => (t.mindscapeProgress === P5X_MINDSCAPE_VENUS_GATED ? VENUS_ICON : undefined),
  },
  levelGap(
    'mindscapeCore',
    'Core',
    (t) => t.mindscapeCoreProgress,
    P5X_MAX_CORE_PROGRESS,
    (t) => t.hasMindscapeCore,
  ),
  levelGap('weaponLevel', 'Weapon Lv', (t) => t.weaponLevel, P5X_WEAPON_MAX_LEVEL),
  levelGap(
    'revelationSlots',
    'Revelations',
    (t) => countEquippedRevelations(t.revelations),
    REVELATION_SLOTS.length,
  ),
  scoreGap('revelations', 'Revelations', calculateRevelationScore),
];

export const P5X_PRIORITY_CONFIG: PriorityViewConfig<P5xTrackedThief> = {
  rules: P5X_GAP_RULES,
  completion: P5X_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['skills', 'mindscape', 'mindscapeCore', 'revelationSlots', 'revelations'],
    level: (e) => e.level,
    score: calculateRevelationScore,
  },
  resolveImage: (t) => getMugshotUrl(t.imageUrl),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
