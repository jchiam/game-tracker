import type { SpTrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { SP_COMPLETION_PARTS } from '@/pages/silver-palace/completionWeights';
import { equipGap, levelGap, type GapRule } from '@/utils/buildPriority';
import {
  SP_MAX_LEVEL,
  SP_MAX_METHOD_PROGRESS,
  SP_MOTIVE_MAX_LEVEL,
} from '@/hooks/silver-palace/characterLimits';
import { getMugshotUrl } from '@/lib/imagekit';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';
import { SP_IMPLEMENT_SLOTS } from '@/data/silver-palace/implements';
import {
  filledImplementCount,
  formatImplementMatch,
  resolveImplementMatch,
} from '@/pages/silver-palace/components/implementMatch';

/** Method-progress rung at Lv. 9, waiting on rare items that vary by Character. */
const METHOD_GATED = 1;

/**
 * Implement set rule: open while preferred sets exist and the complete set is
 * not the first of them. The label reuses the card's match badge text, so the
 * card and the Priority view never disagree. With no preferred sets it is
 * closed, as the equipment score gap is without build preferences.
 */
const implementSetGap: GapRule<SpTrackedCharacter> = {
  id: 'implementSet',
  isOpen: (c) => {
    const match = resolveImplementMatch(c);
    return match !== null && !(match.kind === 'rank' && match.rank === 0);
  },
  label: (c) => {
    const match = resolveImplementMatch(c);
    return match === null ? 'Set' : `Set ${formatImplementMatch(match)}`;
  },
  // Farmable but open-ended, like an equipment score: the right set is a drop.
  kind: () => 'rng',
};

/**
 * Silver Palace Gap Rules. Psyche and Motive rank are raised by duplicate
 * copies, so neither gets a rule. The gated Method rung is a gap; its items vary
 * by Character, so it declares its kind instead of carrying a gate item icon.
 * Implements: slots filled, then the set.
 */
export const SP_GAP_RULES: GapRule<SpTrackedCharacter>[] = [
  levelGap('level', 'Lv', (c) => c.level, SP_MAX_LEVEL),
  {
    id: 'methods',
    isOpen: (c) => c.methodProgress < SP_MAX_METHOD_PROGRESS,
    label: (c) => (c.methodProgress === METHOD_GATED ? 'Methods gated' : 'Methods'),
    kind: (c) => (c.methodProgress === METHOD_GATED ? 'blocked' : 'finite'),
  },
  equipGap('motive', 'No Motive', (c) => c.motiveId !== null),
  levelGap(
    'motiveLevel',
    'Motive Lv',
    (c) => c.motiveLevel,
    SP_MOTIVE_MAX_LEVEL,
    (c) => c.motiveId !== null,
  ),
  levelGap('implements', 'Implements', filledImplementCount, SP_IMPLEMENT_SLOTS.length),
  implementSetGap,
];

export const SP_PRIORITY_CONFIG: PriorityViewConfig<SpTrackedCharacter> = {
  rules: SP_GAP_RULES,
  completion: SP_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['methods', 'implements', 'implementSet'],
    level: (e) => e.level,
  },
  resolveImage: (c) => getMugshotUrl(resolveCharacterImage(c, c.avatarVariant)),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
