import { describe, it, expect } from 'vitest';
import { gateItemIconUrl, namedGateIcon, decorativeGateIcon } from '@/lib/gateItems';

// ImageKit is not configured under test, so URLs fall back to the local path.
const ITEM = { name: 'Some Item', imageUrl: '/assets/some-game/items/some-item.webp' };

describe('gateItems helpers', () => {
  it('resolves the icon URL from the item path', () => {
    expect(gateItemIconUrl(ITEM)).toContain('items/some-item.webp');
  });

  it('builds a named icon whose alt is the item name', () => {
    expect(namedGateIcon(ITEM)).toEqual({ src: gateItemIconUrl(ITEM), alt: 'Some Item' });
  });

  it('builds a decorative icon with empty alt', () => {
    expect(decorativeGateIcon(ITEM)).toEqual({ src: gateItemIconUrl(ITEM), alt: '' });
  });
});
