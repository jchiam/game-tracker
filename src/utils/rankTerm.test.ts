import { describe, it, expect } from 'vitest';
import { rankTerm } from '@/utils/rankTerm';

describe('rankTerm', () => {
  it('steps down 0.25 per rank to a 0.25 floor, and is 0 when off-build', () => {
    expect([0, 1, 2, 3, 4, 9, -1].map(rankTerm)).toEqual([1, 0.75, 0.5, 0.25, 0.25, 0.25, 0]);
  });
});
