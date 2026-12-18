import { describe, it, expect, vi } from 'vitest';

// A fixed Implement set catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/implementSets', async () => ({
  ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
}));
import {
  completeImplementSet,
  filledImplementCount,
  formatImplementMatch,
  implementDigest,
  implementMatchProgress,
  implementSlots,
  resolveImplementMatch,
} from '@/pages/silver-palace/components/implementMatch';

// Fixture ids; their short names are Embers, Spoon and Grime.
const EMBERS = 'embers-and-flame';
const SPOON = 'born-with-a-silver-spoon';
const GRIME = 'city-grime-alliance';

const make = (
  [implementHead, implementNeck, implementSecondary, implementAccessory]: (string | null)[],
  implementSetPreferences: string[] = [],
) => ({
  implementHead,
  implementNeck,
  implementSecondary,
  implementAccessory,
  implementSetPreferences,
});

const matchText = (c: ReturnType<typeof make>) => {
  const match = resolveImplementMatch(c);
  return match === null ? null : formatImplementMatch(match);
};

describe('implementSlots', () => {
  it('lists the slots in game order with their catalog sets', () => {
    const slots = implementSlots(make([EMBERS, null, 'retired-set', null]));
    expect(slots.map((s) => s.slot)).toEqual(['head', 'neck', 'secondary', 'accessory']);
    expect(slots[0].set?.name).toBe('Embers and Flame');
    expect(slots[2]).toMatchObject({ setId: 'retired-set', set: null });
  });

  it('counts a stale id as a filled slot', () => {
    expect(filledImplementCount(make([EMBERS, null, 'retired-set', null]))).toBe(2);
  });
});

describe('Complete set', () => {
  it('is the set when all four slots hold it', () => {
    expect(completeImplementSet(make([EMBERS, EMBERS, EMBERS, EMBERS]))).toBe(EMBERS);
  });

  it('is none when one slot holds another set', () => {
    expect(completeImplementSet(make([EMBERS, EMBERS, EMBERS, SPOON]))).toBeNull();
  });

  it('is none when one slot is empty', () => {
    expect(completeImplementSet(make([EMBERS, EMBERS, null, EMBERS]))).toBeNull();
    expect(completeImplementSet(make([null, null, null, null]))).toBeNull();
  });
});

describe('Implement match badge', () => {
  it('shows #1 at full teal for the first choice complete', () => {
    const c = make([EMBERS, EMBERS, EMBERS, EMBERS], [EMBERS, SPOON]);
    expect(matchText(c)).toBe('#1');
    expect(implementMatchProgress(resolveImplementMatch(c)!, 2)).toEqual([2, 0, 2]);
  });

  it('shows #2, stepped toward rust, for a lower choice complete', () => {
    const c = make([SPOON, SPOON, SPOON, SPOON], [EMBERS, SPOON, GRIME]);
    expect(matchText(c)).toBe('#2');
    expect(implementMatchProgress(resolveImplementMatch(c)!, 3)).toEqual([2, 0, 3]);
  });

  it('shows Off-build in rust for a complete set the list does not hold', () => {
    const c = make([GRIME, GRIME, GRIME, GRIME], [EMBERS]);
    expect(matchText(c)).toBe('Off-build');
    expect(implementMatchProgress(resolveImplementMatch(c)!, 1)).toEqual([0, 0, 1]);
  });

  it('shows the most slots one preferred set fills, not the first choice alone', () => {
    const c = make([SPOON, GRIME, SPOON, null], [GRIME, SPOON]);
    expect(matchText(c)).toBe('2/4');
    expect(implementMatchProgress(resolveImplementMatch(c)!, 2)).toEqual([2, 0, 4]);
  });

  it('shows 0/4 when no preferred set is equipped', () => {
    expect(matchText(make([null, null, null, null], [EMBERS]))).toBe('0/4');
  });

  it('is absent with no preferences', () => {
    expect(resolveImplementMatch(make([EMBERS, EMBERS, EMBERS, EMBERS]))).toBeNull();
  });
});

describe('Implement digest line', () => {
  const text = (c: ReturnType<typeof make>) =>
    implementDigest(c)
      .map((g) => `${g.label} ×${g.count}`)
      .join(' · ');

  it('reads a complete set as its short name ×4', () => {
    expect(text(make([EMBERS, EMBERS, EMBERS, EMBERS]))).toBe('Embers ×4');
  });

  it('orders mixed sets by count, then short name', () => {
    expect(text(make([SPOON, GRIME, SPOON, null]))).toBe('Spoon ×2 · Grime ×1');
    expect(text(make([SPOON, GRIME, EMBERS, null]))).toBe('Embers ×1 · Grime ×1 · Spoon ×1');
  });

  it('is empty when nothing is equipped', () => {
    expect(implementDigest(make([null, null, null, null]))).toEqual([]);
  });

  it('shows a stale id raw', () => {
    expect(text(make(['retired-set', null, null, null]))).toBe('retired-set ×1');
  });
});
