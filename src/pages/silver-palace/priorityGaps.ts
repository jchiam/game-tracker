import type { SpTrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { flagGap, levelGap, type GapRule } from '@/utils/buildPriority';
import { SP_MAX_LEVEL, SP_MOTIVE_MAX_LEVEL } from '@/hooks/silver-palace/characterLimits';
import { getMugshotUrl } from '@/lib/imagekit';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';

/**
 * Silver Palace Gap Rules. Psyche and Motive rank are raised by duplicate
 * copies, so neither gets a rule.
 */
export const SP_GAP_RULES: GapRule<SpTrackedCharacter>[] = [
  levelGap('level', 'Lv', (c) => c.level, SP_MAX_LEVEL),
  flagGap('motive', 'No Motive', (c) => c.motiveId !== null),
  levelGap(
    'motiveLevel',
    'Motive Lv',
    (c) => c.motiveLevel,
    SP_MOTIVE_MAX_LEVEL,
    (c) => c.motiveId !== null,
  ),
];

export const SP_PRIORITY_CONFIG: PriorityViewConfig<SpTrackedCharacter> = {
  rules: SP_GAP_RULES,
  resolveImage: (c) => getMugshotUrl(resolveCharacterImage(c, c.avatarVariant)),
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};
