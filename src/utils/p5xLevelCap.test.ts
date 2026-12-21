import { describe, it, expect } from 'vitest';
import { p5xLevelCap } from '@/utils/p5xLevelCap';

describe('p5xLevelCap', () => {
  it('follows the Core Increase Level Cap stages for an eligible Thief', () => {
    const caps = [0, 1, 2, 3, 4, 5].map((mindscapeCoreProgress) =>
      p5xLevelCap({ hasMindscapeCore: true, mindscapeCoreProgress }),
    );
    expect(caps).toEqual([80, 80, 90, 100, 100, 100]);
  });

  it('stays at 80 for an ineligible Thief whatever progress is stored', () => {
    expect(p5xLevelCap({ hasMindscapeCore: false, mindscapeCoreProgress: 3 })).toBe(80);
  });
});
