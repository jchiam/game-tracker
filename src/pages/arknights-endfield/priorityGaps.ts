import type { AeTrackedOperator } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { AE_COMPLETION_PARTS } from '@/pages/arknights-endfield/completionWeights';
import { equipGap, flagGap, levelGap, type GapRule } from '@/utils/buildPriority';
import { AE_MAX_LEVEL, AE_WEAPON_MAX_LEVEL } from '@/hooks/arknights-endfield/operatorLimits';
import { getMugshotUrl } from '@/lib/imagekit';

/**
 * Arknights: Endfield Gap Rules. Potential (stored as `phase`) is raised by
 * duplicate copies, so it gets no rule.
 */
export const AE_GAP_RULES: GapRule<AeTrackedOperator>[] = [
  levelGap('level', 'Lv', (o) => o.level, AE_MAX_LEVEL),
  flagGap('skills', 'Skills', (o) => o.skillsMaxed),
  equipGap('weapon', 'No Weapon', (o) => o.weaponName !== null),
  levelGap(
    'weaponLevel',
    'Weapon Lv',
    (o) => o.weaponLevel,
    AE_WEAPON_MAX_LEVEL,
    (o) => o.weaponName !== null,
  ),
];

export const AE_PRIORITY_CONFIG: PriorityViewConfig<AeTrackedOperator> = {
  rules: AE_GAP_RULES,
  completion: AE_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['skills'],
    level: (e) => e.level,
  },
  resolveImage: (o) => getMugshotUrl(o.imageUrl),
  nouns: { partiesLower: 'squads', partiesTab: 'Squads' },
};
