import { describe, it, expect } from 'vitest';
import {
  calculateCompletion,
  displayCompletion,
  gearProgress,
  ladderProgress,
  sortByCompletion,
  type CompletionPart,
} from '@/utils/completion';

interface Unit {
  name: string;
  isFavorited: boolean;
  a: number;
  b: number;
  hasB: boolean;
  target: boolean;
}

const unit = (over: Partial<Unit> = {}): Unit => ({
  name: 'Unit',
  isFavorited: false,
  a: 1,
  b: 1,
  hasB: true,
  target: true,
  ...over,
});

const PARTS: CompletionPart<Unit>[] = [
  { id: 'a', weight: 60, value: (u) => u.a },
  { id: 'b', weight: 20, value: (u) => u.b, applies: (u) => u.hasB },
  { id: 'gear', weight: 20, value: () => 1, target: { name: 'gear', isSet: (u) => u.target } },
];
const percent = (over: Partial<Unit>) => calculateCompletion(unit(over), PARTS).percent;

describe('calculateCompletion', () => {
  it('sums the weighted parts, unrounded', () => {
    expect(percent({})).toBe(100);
    expect(percent({ a: 0.333, b: 0 })).toBeCloseTo(39.98);
  });

  it('clamps every part to 0–1', () => {
    expect(percent({ a: 5, b: -5 })).toBe(80);
  });

  it('drops a part that does not apply and rescales the rest', () => {
    expect(percent({ hasB: false, a: 0.5 })).toBeCloseTo((50 / 80) * 100);
  });

  it('scores a part with no target 0, keeps its weight, and names it', () => {
    expect(calculateCompletion(unit({ target: false }), PARTS)).toEqual({
      percent: 80,
      missingTargets: ['gear'],
      noTargetSet: true,
    });
    expect(calculateCompletion(unit(), PARTS).missingTargets).toEqual([]);
  });

  it('reports no target set only when every target is missing', () => {
    const flag = (...isSet: boolean[]) =>
      calculateCompletion(
        null,
        isSet.map((set, i) => ({
          id: String(i),
          weight: 1,
          value: () => 1,
          target: { name: String(i), isSet: () => set },
        })),
      ).noTargetSet;
    expect(flag(false, false)).toBe(true);
    expect(flag(true, false)).toBe(false);
    expect(flag(true, true)).toBe(false);
    // A game without targets is not missing any.
    expect(flag()).toBe(false);
  });

  it('is 0 when no part applies', () => {
    expect(calculateCompletion(unit(), []).percent).toBe(0);
  });
});

describe('part values', () => {
  it('measures a ladder from its starting value, clamped', () => {
    expect([1, 41, 81, 90, 0].map((v) => ladderProgress(v, 1, 81))).toEqual([0, 0.5, 1, 1, 0]);
  });

  it('counts a gear score that cannot be computed as 0', () => {
    expect([-1, 0, 80, 100].map(gearProgress)).toEqual([0, 0, 0.8, 1]);
  });
});

describe('displayCompletion', () => {
  it('rounds down, except across floating-point error', () => {
    expect([99.8, 92.5, 99.99999999999999, 100, 0].map(displayCompletion)).toEqual([
      99, 92, 100, 100, 0,
    ]);
  });
});

describe('sortByCompletion', () => {
  it('orders favorites first, then unrounded completion, keeping ties in order', () => {
    const roster = [
      unit({ name: 'A', a: 0.5 }),
      unit({ name: 'B', a: 0.501 }),
      unit({ name: 'C', a: 0.5 }),
      unit({ name: 'Fav', a: 0, isFavorited: true }),
    ];
    expect(sortByCompletion(roster, PARTS).map((u) => u.name)).toEqual(['Fav', 'B', 'A', 'C']);
    expect(roster[0].name).toBe('A');
  });
});
