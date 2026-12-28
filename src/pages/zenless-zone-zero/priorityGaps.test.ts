import { describe, it, expect, afterEach, vi } from 'vitest';

// Lets a test pin the equipment score; null keeps the real scorer.
const pinned = vi.hoisted(() => ({ score: null as number | null }));
vi.mock('@/utils/discScoring', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/discScoring')>();
  return {
    ...real,
    calculateDiscScore: (...args: Parameters<typeof real.calculateDiscScore>) =>
      pinned.score ?? real.calculateDiscScore(...args),
  };
});

import { gapKind } from '@/utils/buildPriority';
import {
  ZZZ_GAP_RULES as RULES,
  ZZZ_PRIORITY_CONFIG,
} from '@/pages/zenless-zone-zero/priorityGaps';
import type { ZzzTrackedAgent as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const piece = { suitId: '31000', mainStat: 'HP', subStats: [] };
const fullGear: T['discs'] = { 1: piece, 2: piece, 3: piece, 4: piece, 5: piece, 6: piece };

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
  discs: fullGear,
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

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      coreSkill: 'finite',
      skills: 'finite',
      wEngine: 'blocked',
      wEngineLevel: 'finite',
      discSlots: 'finite',
      discs: 'rng',
    });
  });

  it('blocks the pass-gated skill rung and keeps the other rungs finite', () => {
    const rule = RULES.find((r) => r.id === 'skills')!;
    expect(gapKind(rule, make({ skillProgress: 1 }))).toBe('blocked');
    expect(gapKind(rule, make({ skillProgress: 0 }))).toBe('finite');
  });

  it('opens the slot gap while any slot is empty, with or without a Target Build', () => {
    expect(
      labels(make({ discs: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null } })),
    ).toEqual(['Discs 0/6']);
    expect(labels(make({ discs: { ...fullGear, 6: null } }))).toEqual(['Discs 5/6']);
    const targeted = make({
      buildPreferences: { ...make().buildPreferences, discSuit4Id: '31000' },
      discs: { ...fullGear, 6: null },
    });
    expect(labels(targeted)).toContain('Discs 5/6');
  });

  describe('equipment pass grade', () => {
    afterEach(() => {
      pinned.score = null;
    });

    it('opens no score gap at grade A or better', () => {
      pinned.score = 70;
      expect(open(make())).not.toContain('discs');
      pinned.score = 95;
      expect(open(make())).not.toContain('discs');
    });

    it('opens the score gap below grade A', () => {
      pinned.score = 69;
      expect(open(make())).toContain('discs');
    });

    it('reads the gear alone, whatever item is equipped beside it', () => {
      pinned.score = 90;
      expect(open(make({ wEnginePreferences: ['another'] }))).not.toContain('discs');
      pinned.score = 60;
      expect(labels(make({ wEnginePreferences: ['engine'] }))).toEqual(['Discs B']);
    });
  });
});
