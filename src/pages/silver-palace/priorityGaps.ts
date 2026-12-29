import type { SpTrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { SP_COMPLETION_PARTS } from '@/pages/silver-palace/completionWeights';
import { equipGap, levelGap, type GapRule } from '@/utils/buildPriority';
import { SP_MAX_LEVEL, SP_MOTIVE_MAX_LEVEL } from '@/hooks/silver-palace/characterLimits';
import { getMugshotUrl } from '@/lib/imagekit';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';
import { SP_IMPLEMENT_SLOTS } from '@/data/silver-palace/implements';
import {
  filledImplementCount,
  formatImplementMatch,
  resolveImplementMatch,
} from '@/pages/silver-palace/components/implementMatch';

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
 * copies, so neither gets a rule. Implements: slots filled, then the set.
 */
export const SP_GAP_RULES: GapRule<SpTrackedCharacter>[] = [
  levelGap('level', 'Lv', (c) => c.level, SP_MAX_LEVEL),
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
    order: ['implements', 'implementSet'],
    level: (e) => e.level,
  },
  resolveImage: (c) => getMugshotUrl(resolveCharacterImage(c, c.avatarVariant)),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
