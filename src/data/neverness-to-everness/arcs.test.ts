import { describe, it, expect } from 'vitest';
import { ALL_ARCS } from '@/data/neverness-to-everness/arcs';
import { ALL_CHARACTERS } from '@/data/neverness-to-everness/characters';

// Character types come from the API's tag name, Arc types from a hardcoded map
// in scripts/update-n2e-data.mjs, so the two vocabularies can drift apart.
describe('N2E Arc types', () => {
  it('names every character Arc type the way the Arc catalog does', () => {
    const arcTypes = new Set(ALL_ARCS.map((a) => a.arcType));
    const unmatched = ALL_CHARACTERS.filter((c) => !arcTypes.has(c.arcType)).map(
      (c) => `${c.id}: ${c.arcType}`,
    );
    expect(unmatched).toEqual([]);
  });
});
