import { describe, it, expect } from 'vitest';
import { resolveArcRank } from '@/pages/neverness-to-everness/components/arcMatch';

describe('resolveArcRank', () => {
  it('returns the 0-based rank of the equipped Arc', () => {
    expect(resolveArcRank('a', ['a', 'b'])).toBe(0);
    expect(resolveArcRank('b', ['a', 'b'])).toBe(1);
  });

  it('returns null when no Arc is equipped', () => {
    expect(resolveArcRank(null, ['a'])).toBeNull();
  });

  it('returns null when the equipped Arc is not preferred', () => {
    expect(resolveArcRank('c', ['a', 'b'])).toBeNull();
    expect(resolveArcRank('c', [])).toBeNull();
  });
});
