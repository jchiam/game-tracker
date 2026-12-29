import type { N2ETrackedCharacter } from '@/types';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { N2E_COMPLETION_PARTS } from '@/pages/neverness-to-everness/completionWeights';
import { equipGap, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import {
  N2E_ARC_MAX_LEVEL,
  N2E_CARTRIDGE_MAX_LEVEL,
  N2E_MAX_LEVEL,
} from '@/hooks/neverness-to-everness/characterLimits';
import { calculateCartridgeScore } from '@/utils/cartridgeScoring';
import { getMugshotUrl } from '@/lib/imagekit';

/** Same test the card uses for "a cartridge is equipped". */
const hasCartridge = (c: N2ETrackedCharacter) =>
  !!c.cartridgeId || !!c.cartridgeMainStat || !!c.cartridgeRarity;

/**
 * Neverness to Everness Gap Rules. Awakening and arc tier are treated as
 * raised by duplicate copies, so neither gets a rule.
 */
export const N2E_GAP_RULES: GapRule<N2ETrackedCharacter>[] = [
  levelGap('level', 'Lv', (c) => c.level, N2E_MAX_LEVEL),
  flagGap('abilities', 'Abilities', (c) => c.abilitiesMaxed),
  flagGap('modules', 'Modules', (c) => c.modulesConfigured),
  equipGap('arc', 'No Arc', (c) => c.arcId !== null),
  levelGap(
    'arcLevel',
    'Arc Lv',
    (c) => c.arcLevel,
    N2E_ARC_MAX_LEVEL,
    (c) => c.arcId !== null,
  ),
  equipGap('cartridge', 'No Cartridge', hasCartridge),
  levelGap(
    'cartridgeLevel',
    'Cartridge Lv',
    (c) => c.cartridgeLevel,
    N2E_CARTRIDGE_MAX_LEVEL,
    hasCartridge,
  ),
  scoreGap('cartridgeScore', 'Cartridge', calculateCartridgeScore),
];

export const N2E_PRIORITY_CONFIG: PriorityViewConfig<N2ETrackedCharacter> = {
  rules: N2E_GAP_RULES,
  completion: N2E_COMPLETION_PARTS,
  // Compact roster tiles: level, then the first open ladder in this order.
  glance: {
    order: ['abilities', 'modules', 'cartridgeScore'],
    level: (e) => e.level,
    score: calculateCartridgeScore,
  },
  resolveImage: (c) => getMugshotUrl(c.imageUrl),
  nouns: { partiesLower: 'lineups', partiesTab: 'Lineups' },
};
