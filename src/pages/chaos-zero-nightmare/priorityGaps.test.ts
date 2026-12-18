import { describe, it, expect } from 'vitest';
import {
  CZN_GAP_RULES as RULES,
  CZN_PRIORITY_CONFIG,
} from '@/pages/chaos-zero-nightmare/priorityGaps';
import type { CznTrackedCombatant as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'mei-lin',
  name: 'Mei Lin',
  rarity: 5,
  class: 'Striker',
  element: 'Passion',
  faction: 'Terrascion',
  imageUrl: '/assets/chaos-zero-nightmare/combatants/mei-lin.webp',
  isFavorited: false,
  level: 60,
  ego: 0,
  potentialAttained: true,
  partnerId: 'zeta',
  partnerLevel: 60,
  partnerEgo: 0,
  partnerPreferences: [],
  fragments: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
  fragmentPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [], targetSetIds: [] },
  ...over,
});

describe('CZN gap rules', () => {
  it('has no gap at ego 0 and Partner ego 0 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('closes the level gap at the base cap, not the awakening cap', () => {
    expect(labels(make({ level: 59 }))).toEqual(['Lv 59/60']);
    expect(open(make({ level: 62 }))).toEqual([]);
  });

  it('opens the potential gap', () => {
    expect(open(make({ potentialAttained: false }))).toEqual(['potential']);
  });

  it('counts a missing Partner as one gap', () => {
    expect(open(make({ partnerId: null, partnerLevel: 1 }))).toEqual(['partner']);
  });

  it('opens the Partner level gap once one is equipped', () => {
    expect(labels(make({ partnerLevel: 20 }))).toEqual(['Partner Lv 20/60']);
  });

  it('resolves the face crop', () => {
    expect(CZN_PRIORITY_CONFIG.resolveImage(make())).toMatch(/combatant[-_]faces\/mei-lin\.webp$/);
  });
});
