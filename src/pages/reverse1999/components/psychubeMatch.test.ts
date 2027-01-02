import { describe, it, expect } from 'vitest';
import { resolvePsychubeRank } from '@/pages/reverse1999/components/psychubeMatch';

describe('resolvePsychubeRank', () => {
  it('returns the 0-based rank of the equipped psychube', () => {
    expect(resolvePsychubeRank('a', ['a', 'b'])).toBe(0);
    expect(resolvePsychubeRank('b', ['a', 'b'])).toBe(1);
  });

  it('returns null when no psychube is equipped', () => {
    expect(resolvePsychubeRank(null, ['a'])).toBeNull();
  });

  it('returns null when the equipped psychube is not preferred', () => {
    expect(resolvePsychubeRank('c', ['a', 'b'])).toBeNull();
    expect(resolvePsychubeRank('c', [])).toBeNull();
  });
});
