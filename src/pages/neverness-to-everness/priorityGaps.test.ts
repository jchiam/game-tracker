import { describe, it, expect, afterEach, vi } from 'vitest';

// Lets a test pin the equipment score; null keeps the real scorer.
const pinned = vi.hoisted(() => ({ score: null as number | null }));
vi.mock('@/utils/cartridgeScoring', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/cartridgeScoring')>();
  return {
    ...real,
    calculateCartridgeScore: (...args: Parameters<typeof real.calculateCartridgeScore>) =>
      pinned.score ?? real.calculateCartridgeScore(...args),
  };
});

import { gapKind } from '@/utils/buildPriority';
import {
  N2E_GAP_RULES as RULES,
  N2E_PRIORITY_CONFIG,
} from '@/pages/neverness-to-everness/priorityGaps';
import type { N2ETrackedCharacter as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'baicang',
  sourceId: 'baicang',
  name: 'Baicang',
  rarity: 'S',
  esperType: 'Incantation',
  arcType: 'Burst',
  roles: ['DPS'],
  imageUrl: '/assets/neverness-to-everness/characters/baicang.webp',
  isFavorited: false,
  level: 90,
  modulesConfigured: true,
  abilitiesMaxed: true,
  awakening: [false, false, false, false, false, false],
  arcId: 'arc',
  arcLevel: 80,
  arcTier: 1,
  arcPreferences: [],
  cartridgeId: 'Cosmos_orange',
  cartridgeRarity: 'S',
  cartridgeLevel: 20,
  cartridgeMainStat: null,
  cartridgeSubStats: [],
  cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [], comments: '' },
  ...over,
});

describe('N2E gap rules', () => {
  it('has no gap with no awakening and arc tier 1 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('opens exactly the modules gap when only modules are pending', () => {
    expect(open(make({ modulesConfigured: false }))).toEqual(['modules']);
  });

  it('opens exactly the abilities gap when only abilities are pending', () => {
    expect(open(make({ abilitiesMaxed: false }))).toEqual(['abilities']);
  });

  it('counts a missing arc as one gap', () => {
    expect(open(make({ arcId: null, arcLevel: 1 }))).toEqual(['arc']);
  });

  it('counts a missing cartridge as one gap', () => {
    expect(open(make({ cartridgeId: null, cartridgeRarity: null, cartridgeLevel: 0 }))).toEqual([
      'cartridge',
    ]);
  });

  it('opens level gaps below their caps', () => {
    expect(labels(make({ level: 60, arcLevel: 40, cartridgeLevel: 10 }))).toEqual([
      'Lv 60/90',
      'Arc Lv 40/80',
      'Cartridge Lv 10/20',
    ]);
  });

  it('resolves a face image and names the Lineups tab', () => {
    expect(N2E_PRIORITY_CONFIG.resolveImage(make())).toContain('baicang.webp');
    expect(N2E_PRIORITY_CONFIG.nouns.partiesTab).toBe('Lineups');
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      abilities: 'finite',
      modules: 'finite',
      arc: 'blocked',
      arcLevel: 'finite',
      cartridge: 'blocked',
      cartridgeLevel: 'finite',
      cartridgeScore: 'rng',
    });
  });

  describe('equipment pass grade', () => {
    afterEach(() => {
      pinned.score = null;
    });

    it('opens no score gap at grade A or better', () => {
      pinned.score = 70;
      expect(open(make())).not.toContain('cartridgeScore');
      pinned.score = 95;
      expect(open(make())).not.toContain('cartridgeScore');
    });

    it('opens the score gap below grade A', () => {
      pinned.score = 69;
      expect(open(make())).toContain('cartridgeScore');
    });
  });
});
