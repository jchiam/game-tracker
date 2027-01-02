import { describe, it, expect, vi } from 'vitest';

// A fixed Implement set catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/implementSets', async () => ({
  ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
}));
import { gapKind } from '@/utils/buildPriority';
import { SP_GAP_RULES as RULES, SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';
import type { SpTrackedCharacter as T } from '@/types';

const EMBERS = 'embers-and-flame';
const SPOON = 'born-with-a-silver-spoon';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'rex',
  name: 'Rex',
  rarity: 5,
  attribute: 'Fulmen',
  identity: 'Hero',
  combatStyle: 'Duelist',
  imageUrl: '/assets/silver-palace/characters/rex.webp',
  variants: null,
  isFavorited: false,
  level: 80,
  psyche: 0,
  methodProgress: 2,
  avatarVariant: null,
  motiveId: 'motive',
  motiveLevel: 80,
  motiveRank: 1,
  motivePreferences: [],
  implementHead: EMBERS,
  implementNeck: EMBERS,
  implementSecondary: EMBERS,
  implementAccessory: EMBERS,
  implementSetPreferences: [],
  implementComments: '',
  ...over,
});

describe('SP gap rules', () => {
  it('has no gap at psyche 0 and Motive rank 1 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('has no gap when the complete set is the first preferred set', () => {
    expect(open(make({ implementSetPreferences: [EMBERS, SPOON] }))).toEqual([]);
  });

  describe('Methods', () => {
    const rule = RULES.find((r) => r.id === 'methods')!;

    it('opens a finite gap below the gate', () => {
      const c = make({ methodProgress: 0 });
      expect(labels(c)).toEqual(['Methods']);
      expect(gapKind(rule, c)).toBe('finite');
    });

    it('opens a blocked gap with no item icon at the gate', () => {
      const c = make({ methodProgress: 1 });
      expect(labels(c)).toEqual(['Methods gated']);
      expect(rule.icon?.(c)).toBeUndefined();
      expect(gapKind(rule, c)).toBe('blocked');
    });
  });

  describe('Implements', () => {
    it('opens Implements n/4 while slots are missing', () => {
      const c = make({ implementSecondary: null, implementAccessory: null });
      expect(open(c)).toEqual(['implements']);
      expect(labels(c)).toEqual(['Implements 2/4']);
    });

    it('closes the set gap for the first preferred set complete', () => {
      expect(open(make({ implementSetPreferences: [EMBERS] }))).not.toContain('implementSet');
    });

    it('opens the set gap labelled Set #2 for the second preferred set complete', () => {
      const c = make({ implementSetPreferences: [SPOON, EMBERS] });
      expect(open(c)).toEqual(['implementSet']);
      expect(labels(c)).toEqual(['Set #2']);
    });

    it('labels an unpreferred complete set Set Off-build', () => {
      expect(labels(make({ implementSetPreferences: [SPOON] }))).toEqual(['Set Off-build']);
    });

    it('labels partial progress with the most slots one preferred set fills', () => {
      const c = make({ implementHead: SPOON, implementSetPreferences: [SPOON] });
      expect(labels(c)).toEqual(['Set 1/4']);
    });

    it('keeps the set gap closed without preferred sets, whatever the slots hold', () => {
      const c = make({ implementHead: SPOON, implementNeck: null });
      expect(open(c)).toEqual(['implements']);
    });
  });

  it('counts a missing Motive as one gap', () => {
    expect(open(make({ motiveId: null, motiveLevel: 1 }))).toEqual(['motive']);
  });

  it('opens level gaps below their caps', () => {
    expect(labels(make({ level: 45, motiveLevel: 20 }))).toEqual(['Lv 45/80', 'Motive Lv 20/80']);
  });

  it('resolves the chosen Avatar Variant portrait', () => {
    const variants = [
      { id: 'male', label: 'Male', imageUrl: '/assets/silver-palace/characters/rex--male.webp' },
      {
        id: 'female',
        label: 'Female',
        imageUrl: '/assets/silver-palace/characters/rex--female.webp',
      },
    ];
    expect(SP_PRIORITY_CONFIG.resolveImage(make())).toContain('rex.webp');
    expect(SP_PRIORITY_CONFIG.resolveImage(make({ variants, avatarVariant: 'female' }))).toContain(
      'rex--female.webp',
    );
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      methods: 'finite',
      motive: 'blocked',
      motiveLevel: 'finite',
      implements: 'finite',
      implementSet: 'rng',
    });
  });
});
