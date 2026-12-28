import { describe, it, expect, afterEach, vi } from 'vitest';

// Lets a test pin the equipment score; null keeps the real scorer.
const pinned = vi.hoisted(() => ({ score: null as number | null }));
vi.mock('@/utils/revelationScoring', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/revelationScoring')>();
  return {
    ...real,
    calculateRevelationScore: (...args: Parameters<typeof real.calculateRevelationScore>) =>
      pinned.score ?? real.calculateRevelationScore(...args),
  };
});

import { gapKind } from '@/utils/buildPriority';
import {
  P5X_GAP_RULES as RULES,
  P5X_PRIORITY_CONFIG,
} from '@/pages/persona-5-phantom-x/priorityGaps';
import type { P5xTrackedThief as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const piece: T['revelations']['sun'] = { setId: 'power', mainStat: null, subStats: [] };
const fullGear: T['revelations'] = {
  sun: piece,
  moon: piece,
  star: piece,
  sky: piece,
  space: piece,
};

const make = (over: Partial<T> = {}): T => ({
  id: 'ann-takamaki',
  name: 'Ann Takamaki',
  codename: 'Panther',
  personaName: 'Carmen',
  rarity: 5,
  role: 'Multi-target',
  element: 'Fire',
  imageUrl: '/assets/persona-5-phantom-x/thieves/ann-takamaki.webp',
  hasMindscapeCore: false,
  isFavorited: false,
  level: 80,
  awareness: 0,
  skillProgress: 2,
  mindscapeProgress: 3,
  mindscapeCoreProgress: 0,
  weaponRarity: 2,
  weaponLevel: 80,
  weaponForge: 0,
  revelations: fullGear,
  revelationPreferences: {
    heavensSetId: null,
    spaceSetId: null,
    mainStats: { moon: [], star: [], sky: [] },
    subStats: [],
    comments: '',
  },
  ...over,
});

describe('P5X gap rules', () => {
  it('has no gap at awareness 0, forge 0, and a 2-star weapon when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('opens no Mindscape Core gap for a thief without one', () => {
    expect(open(make({ mindscapeCoreProgress: 0 }))).not.toContain('mindscapeCore');
  });

  it('opens the Mindscape Core gap for a thief that has one', () => {
    expect(labels(make({ hasMindscapeCore: true, mindscapeCoreProgress: 1 }))).toEqual([
      'Core 1/5',
    ]);
  });

  it('evaluates the level gap against the cap raised by the Mindscape Core', () => {
    const raised = make({ hasMindscapeCore: true, mindscapeCoreProgress: 5 });
    expect(labels(raised)).toEqual(['Lv 80/100']);
    expect(open(make({ hasMindscapeCore: true, mindscapeCoreProgress: 5, level: 100 }))).toEqual(
      [],
    );
  });

  it('keeps the rose-gated skill rung open with the incense icon', () => {
    const gated = make({ skillProgress: 1 });
    expect(labels(gated)).toEqual(['Skills gated']);
    const rule = RULES.find((r) => r.id === 'skills')!;
    expect(rule.icon?.(gated)?.alt).toBe('Everlasting Incense');
    expect(rule.icon?.(make({ skillProgress: 0 }))).toBeUndefined();
  });

  it('labels each mindscape rung and marks the Venus-gated one', () => {
    const rule = RULES.find((r) => r.id === 'mindscape')!;
    expect(rule.label(make({ mindscapeProgress: 0 }))).toBe('Mindscape');
    expect(rule.label(make({ mindscapeProgress: 1 }))).toBe('Inner Mindscape');
    expect(rule.label(make({ mindscapeProgress: 2 }))).toBe('Mindscape gated');
    expect(rule.icon?.(make({ mindscapeProgress: 2 }))?.alt).toBe('Venus Gem');
    expect(rule.icon?.(make({ mindscapeProgress: 1 }))).toBeUndefined();
  });

  it('opens the weapon level gap below the cap', () => {
    expect(labels(make({ weaponLevel: 40 }))).toEqual(['Weapon Lv 40/80']);
  });

  it('resolves a face image', () => {
    expect(P5X_PRIORITY_CONFIG.resolveImage(make())).toContain('ann-takamaki.webp');
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      skills: 'finite',
      mindscape: 'finite',
      mindscapeCore: 'finite',
      weaponLevel: 'finite',
      revelationSlots: 'finite',
      revelations: 'rng',
    });
  });

  it('blocks the rose-gated skill rung and keeps the other rungs finite', () => {
    const rule = RULES.find((r) => r.id === 'skills')!;
    expect(gapKind(rule, make({ skillProgress: 1 }))).toBe('blocked');
    expect(gapKind(rule, make({ skillProgress: 0 }))).toBe('finite');
  });

  it('blocks the Venus-gated mindscape rung and keeps the other rungs finite', () => {
    const rule = RULES.find((r) => r.id === 'mindscape')!;
    expect(gapKind(rule, make({ mindscapeProgress: 2 }))).toBe('blocked');
    expect(gapKind(rule, make({ mindscapeProgress: 1 }))).toBe('finite');
  });

  it('opens the slot gap while any slot is empty, with or without a Target Build', () => {
    expect(
      labels(make({ revelations: { sun: null, moon: null, star: null, sky: null, space: null } })),
    ).toEqual(['Revelations 0/5']);
    expect(labels(make({ revelations: { ...fullGear, space: null } }))).toEqual([
      'Revelations 4/5',
    ]);
    const targeted = make({
      revelationPreferences: { ...make().revelationPreferences, heavensSetId: 'power' },
      revelations: { ...fullGear, space: null },
    });
    expect(labels(targeted)).toContain('Revelations 4/5');
  });

  describe('equipment pass grade', () => {
    afterEach(() => {
      pinned.score = null;
    });

    it('opens no score gap at grade A or better', () => {
      pinned.score = 70;
      expect(open(make())).not.toContain('revelations');
      pinned.score = 95;
      expect(open(make())).not.toContain('revelations');
    });

    it('opens the score gap below grade A', () => {
      pinned.score = 69;
      expect(open(make())).toContain('revelations');
    });
  });
});
