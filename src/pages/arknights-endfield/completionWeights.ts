import type { AeTrackedOperator } from '@/types';
import { AE_MAX_LEVEL, AE_WEAPON_MAX_LEVEL } from '@/hooks/arknights-endfield/operatorLimits';
import { resolveWeaponRank } from '@/pages/arknights-endfield/components/weaponMatch';
import { ladderProgress, type CompletionPart } from '@/utils/completion';
import { rankTerm } from '@/utils/rankTerm';

/** Arknights: Endfield completion parts. Potential (`phase`) is a duplicate rank and never counts. */
export const AE_COMPLETION_PARTS: CompletionPart<AeTrackedOperator>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 35,
    value: (o) => ladderProgress(o.level, 1, AE_MAX_LEVEL),
  },
  { id: 'skills', label: 'Skills', weight: 30, value: (o) => Number(o.skillsMaxed) },
  {
    id: 'weapon',
    label: 'Weapon equipped',
    weight: 5,
    value: (o) => Number(o.weaponName !== null),
  },
  {
    id: 'weaponLevel',
    label: 'Weapon level',
    weight: 20,
    value: (o) => (o.weaponName ? ladderProgress(o.weaponLevel, 1, AE_WEAPON_MAX_LEVEL) : 0),
  },
  {
    id: 'weaponMatch',
    label: 'Weapon match',
    weight: 10,
    value: (o) => rankTerm(resolveWeaponRank(o.weaponName, o.weaponPreferences) ?? -1),
    target: { name: 'weapon', isSet: (o) => o.weaponPreferences.length > 0 },
  },
];
