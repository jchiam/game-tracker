import { describe, it, expect } from 'vitest';
import { sortMotivesForDisplay } from '@/pages/silver-palace/components/motiveSort';
import type { SpMotive } from '@/data/silver-palace/motives';

const motive = (id: string, name: string, rarity: 3 | 4 | 5): SpMotive => ({
  id,
  name,
  rarity,
  identity: 'Hero',
  imageUrl: `/assets/silver-palace/motives/${id}.webp`,
});

describe('sortMotivesForDisplay', () => {
  it('orders by rarity descending, then name ascending', () => {
    const input = [
      motive('c', 'Cinder', 3),
      motive('z', 'Zenith', 5),
      motive('l', 'Lantern', 4),
      motive('a', 'Aurora', 5),
    ];
    expect(sortMotivesForDisplay(input).map((m) => m.id)).toEqual(['a', 'z', 'l', 'c']);
  });

  it('keeps both of two same-named Motives', () => {
    const input = [
      motive('the-lucidity-mystery-alt', 'The Lucidity Mystery', 5),
      motive('the-lucidity-mystery', 'The Lucidity Mystery', 5),
    ];
    expect(
      sortMotivesForDisplay(input)
        .map((m) => m.id)
        .sort(),
    ).toEqual(['the-lucidity-mystery', 'the-lucidity-mystery-alt']);
  });

  it('does not mutate the input', () => {
    const input = [motive('z', 'Zenith', 5), motive('a', 'Aurora', 5)];
    const snapshot = [...input];
    sortMotivesForDisplay(input);
    expect(input).toEqual(snapshot);
  });
});
