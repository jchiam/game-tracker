import { describe, it, expect } from 'vitest';
import {
  ZZZ_GAP_RULES as RULES,
  ZZZ_PRIORITY_CONFIG,
} from '@/pages/zenless-zone-zero/priorityGaps';
import type { ZzzTrackedAgent as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: '1011',
  name: 'Anby',
  rarity: 3,
  specialty: 'Stun',
  element: 'Elec',
  imageUrl: '/assets/zenless-zone-zero/agents/1011.webp',
  isFavorited: false,
  level: 60,
  mindscape: 0,
  coreSkill: 6,
  skillProgress: 2,
  discs: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
  buildPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [] },
  wEngineId: 'engine',
  wEngineLevel: 60,
  wEnginePhase: 1,
  wEnginePreferences: [],
  ...over,
});

describe('ZZZ gap rules', () => {
  it('has no gap at mindscape 0 and W-Engine phase 1 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('labels the core skill gap with the current letter', () => {
    expect(labels(make({ coreSkill: 4 }))).toEqual(['Core D']);
  });

  it('keeps the pass-gated skill rung open and gives it the pass icon', () => {
    const gated = make({ skillProgress: 1 });
    expect(labels(gated)).toEqual(['Skills gated']);
    const rule = RULES.find((r) => r.id === 'skills')!;
    expect(rule.icon?.(gated)?.alt).toBe('Hamster Cage Pass');
    expect(rule.icon?.(make({ skillProgress: 0 }))).toBeUndefined();
    expect(labels(make({ skillProgress: 0 }))).toEqual(['Skills']);
  });

  it('counts a missing W-Engine as one gap', () => {
    expect(open(make({ wEngineId: null, wEngineLevel: 0 }))).toEqual(['wEngine']);
  });

  it('opens level and W-Engine level gaps below their caps', () => {
    expect(labels(make({ level: 50, wEngineLevel: 30 }))).toEqual([
      'Lv 50/60',
      'W-Engine Lv 30/60',
    ]);
  });

  it('resolves a face image', () => {
    expect(ZZZ_PRIORITY_CONFIG.resolveImage(make())).toContain('1011.webp');
  });
});
