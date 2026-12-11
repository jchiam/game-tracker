import { describe, it, expect } from 'vitest';
import {
  GATE_ITEMS,
  namedGateIcon,
  decorativeGateIcon,
} from '@/pages/persona-5-phantom-x/gateItems';

// The match against the update script's upload table lives in
// scripts/lib/p5x-items.test.mjs (it imports this module).
describe('gateItems', () => {
  it('builds named and decorative icons', () => {
    expect(namedGateIcon(GATE_ITEMS.venusGem).alt).toBe('Venus Gem');
    expect(decorativeGateIcon(GATE_ITEMS.everlastingIncense).alt).toBe('');
    expect(namedGateIcon(GATE_ITEMS.venusGem).src).toContain('items/venus-gem.webp');
  });
});
