import { describe, it, expect } from 'vitest';
import { isEquipGap, type GapRule } from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { AE_PRIORITY_CONFIG } from '@/pages/arknights-endfield/priorityGaps';
import { CZN_PRIORITY_CONFIG } from '@/pages/chaos-zero-nightmare/priorityGaps';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';
import { N2E_PRIORITY_CONFIG } from '@/pages/neverness-to-everness/priorityGaps';
import { P5X_PRIORITY_CONFIG } from '@/pages/persona-5-phantom-x/priorityGaps';
import { R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';

/**
 * Glance-order contract (`shared-compact-roster`): every roster-modality game
 * declares a glance order whose ids name its own Gap Rules, holding only
 * grindable ladders — never level, an equipment level, or an equipment-presence
 * rule. A misspelled id would otherwise be skipped without a sound.
 */
const CONFIGS: Record<string, PriorityViewConfig<any>> = {
  hsr: HSR_PRIORITY_CONFIG,
  zzz: ZZZ_PRIORITY_CONFIG,
  r1999: R1999_PRIORITY_CONFIG,
  p5x: P5X_PRIORITY_CONFIG,
  ae: AE_PRIORITY_CONFIG,
  n2e: N2E_PRIORITY_CONFIG,
  czn: CZN_PRIORITY_CONFIG,
  sp: SP_PRIORITY_CONFIG,
};

const EXPECTED_ORDERS: Record<string, string[]> = {
  hsr: ['traces', 'relicSlots', 'relics'],
  zzz: ['skills', 'coreSkill', 'discSlots', 'discs'],
  r1999: ['resonance', 'euphoria'],
  p5x: ['skills', 'mindscape', 'mindscapeCore', 'revelationSlots', 'revelations'],
  ae: ['skills'],
  n2e: ['abilities', 'modules', 'cartridgeScore'],
  czn: ['potential', 'fragmentSlots', 'fragments'],
  sp: ['methods', 'implements', 'implementSet'],
};

describe.each(Object.entries(CONFIGS))('%s glance order', (game, config) => {
  const order = config.glance?.order ?? [];
  const ruleOf = (id: string) => config.rules.find((r: GapRule<unknown>) => r.id === id);

  it('is declared with the spec order', () => {
    expect(order).toEqual(EXPECTED_ORDERS[game]);
  });

  it('names only rules the config declares', () => {
    expect(order.filter((id) => !ruleOf(id))).toEqual([]);
  });

  it('holds no level or equipment level rule', () => {
    expect(order.filter((id) => /level$/i.test(id))).toEqual([]);
  });

  it('holds no equipment-presence rule', () => {
    expect(order.filter((id) => isEquipGap(ruleOf(id)!))).toEqual([]);
  });

  it('has no duplicate ids', () => {
    expect(new Set(order).size).toBe(order.length);
  });
});
