import { describe, it, expect } from 'vitest';
import { resolveMotiveRank } from '@/pages/silver-palace/components/motiveMatch';

describe('resolveMotiveRank', () => {
  it('returns the 0-based rank of the equipped Motive', () => {
    expect(resolveMotiveRank('b', ['a', 'b', 'c'])).toBe(1);
    expect(resolveMotiveRank('a', ['a'])).toBe(0);
  });

  it('returns null when no Motive is equipped', () => {
    expect(resolveMotiveRank(null, ['a'])).toBeNull();
  });

  it('returns null when the equipped Motive is not preferred', () => {
    expect(resolveMotiveRank('b', ['a', 'c'])).toBeNull();
    expect(resolveMotiveRank('b', [])).toBeNull();
  });

  it('tells two same-named Motives apart by id', () => {
    expect(
      resolveMotiveRank('the-lucidity-mystery-alt', [
        'the-lucidity-mystery',
        'the-lucidity-mystery-alt',
      ]),
    ).toBe(1);
  });
});
