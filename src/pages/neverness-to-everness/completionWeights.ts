import type { N2ETrackedCharacter } from '@/types';
import {
  N2E_ARC_MAX_LEVEL,
  N2E_CARTRIDGE_MAX_LEVEL,
  N2E_MAX_LEVEL,
} from '@/hooks/neverness-to-everness/characterLimits';
import { calculateCartridgeScore, hasCartridgePreferences } from '@/utils/cartridgeScoring';
import { gearProgress, ladderProgress, type CompletionPart } from '@/utils/completion';

/**
 * Neverness to Everness completion parts. The cartridge parts test
 * `cartridgeId`, because a stored main stat can outlive a cleared cartridge.
 * Awakening and arc tier are duplicate ranks and never count.
 */
export const N2E_COMPLETION_PARTS: CompletionPart<N2ETrackedCharacter>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 25,
    value: (c) => ladderProgress(c.level, 1, N2E_MAX_LEVEL),
  },
  { id: 'abilities', label: 'Abilities', weight: 20, value: (c) => Number(c.abilitiesMaxed) },
  { id: 'modules', label: 'Modules', weight: 10, value: (c) => Number(c.modulesConfigured) },
  { id: 'arc', label: 'Arc equipped', weight: 5, value: (c) => Number(c.arcId !== null) },
  {
    id: 'arcLevel',
    label: 'Arc level',
    weight: 15,
    value: (c) => (c.arcId ? ladderProgress(c.arcLevel, 1, N2E_ARC_MAX_LEVEL) : 0),
  },
  {
    id: 'cartridgeLevel',
    label: 'Cartridge level',
    weight: 10,
    value: (c) =>
      c.cartridgeId ? ladderProgress(c.cartridgeLevel, 0, N2E_CARTRIDGE_MAX_LEVEL) : 0,
  },
  {
    id: 'cartridgeScore',
    label: 'Cartridge score',
    weight: 15,
    value: (c) => (c.cartridgeId ? gearProgress(calculateCartridgeScore(c)) : 0),
    target: { name: 'cartridge', isSet: (c) => hasCartridgePreferences(c.cartridgePreferences) },
  },
];
