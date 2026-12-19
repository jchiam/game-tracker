import type { AeTrackedOperator } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { equipGap, flagGap, levelGap, type GapRule } from '@/utils/buildPriority';
import {
  AE_MAX_LEVEL,
  AE_MAX_PHASE,
  AE_WEAPON_MAX_LEVEL,
} from '@/hooks/arknights-endfield/operatorLimits';
import { getMugshotUrl } from '@/lib/imagekit';

/** Arknights: Endfield Gap Rules. No dupe-gated rank is tracked for this game. */
export const AE_GAP_RULES: GapRule<AeTrackedOperator>[] = [
  levelGap('level', 'Lv', (o) => o.level, AE_MAX_LEVEL),
  levelGap('phase', 'Phase', (o) => o.phase, AE_MAX_PHASE),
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
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['phase', 'skills'],
    level: (e) => e.level,
  },
  resolveImage: (o) => getMugshotUrl(o.imageUrl),
  nouns: { partiesLower: 'squads', partiesTab: 'Squads' },
};
