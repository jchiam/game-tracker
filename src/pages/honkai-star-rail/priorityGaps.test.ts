import { describe, it, expect, afterEach, vi } from 'vitest';

// Lets a test pin the equipment score; null keeps the real scorer.
const pinned = vi.hoisted(() => ({ score: null as number | null }));
vi.mock('@/utils/relicScoring', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/relicScoring')>();
  return {
    ...real,
    calculateRelicScore: (...args: Parameters<typeof real.calculateRelicScore>) =>
      pinned.score ?? real.calculateRelicScore(...args),
  };
});

import { gapKind } from '@/utils/buildPriority';
import { HSR_GAP_RULES as RULES, HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';
import type { HsrTrackedCharacter as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const piece = { setId: '101', mainStat: 'HP', subStats: [] };
const fullGear: T['relics'] = {
  head: piece,
  hands: piece,
  body: piece,
  feet: piece,
  sphere: piece,
  rope: piece,
};

const make = (over: Partial<T> = {}): T => ({
  id: 'acheron',
  name: 'Acheron',
  element: 'Thunder',
  path: 'Nihility',
  imageUrl: '/assets/acheron.webp',
  isFavorited: false,
  level: 80,
  tracesAttained: true,
  useAltPortrait: false,
  lightConeId: 'cone',
  lightConeLevel: 80,
  eidolon: 0,
  lightConeSuperimposition: 1,
  lightConePreferences: [],
  relics: fullGear,
  buildPreferences: { mainStats: { body: [], feet: [], sphere: [], rope: [] }, subStats: [] },
  ...over,
});

describe('HSR gap rules', () => {
  it('has no gap for a maxed character at E0 and superimposition 1 with no build preferences', () => {
    expect(open(make())).toEqual([]);
  });

  it('opens the level gap below the cap with the current value', () => {
    expect(labels(make({ level: 70 }))).toEqual(['Lv 70/80']);
  });

  it('opens exactly the traces gap when only traces are pending', () => {
    expect(open(make({ tracesAttained: false }))).toEqual(['traces']);
  });

  it('counts a missing Light Cone as one gap, not also a level gap', () => {
    expect(open(make({ lightConeId: null, lightConeLevel: 1 }))).toEqual(['lightCone']);
  });

  it('opens the Light Cone level gap once one is equipped', () => {
    expect(labels(make({ lightConeLevel: 40 }))).toEqual(['Cone Lv 40/80']);
  });

  it('resolves a face image and names the Parties tab', () => {
    expect(HSR_PRIORITY_CONFIG.resolveImage(make())).toContain('acheron.webp');
    expect(HSR_PRIORITY_CONFIG.nouns.partiesTab).toBe('Parties');
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      traces: 'finite',
      lightCone: 'blocked',
      lightConeLevel: 'finite',
      relicSlots: 'finite',
      relics: 'rng',
    });
  });

  it('opens the slot gap while any slot is empty, with or without a Target Build', () => {
    expect(
      labels(
        make({
          relics: { head: null, hands: null, body: null, feet: null, sphere: null, rope: null },
        }),
      ),
    ).toEqual(['Relics 0/6']);
    expect(labels(make({ relics: { ...fullGear, rope: null } }))).toEqual(['Relics 5/6']);
    const targeted = make({
      buildPreferences: { ...make().buildPreferences, relicSetId: '101' },
      relics: { ...fullGear, rope: null },
    });
    expect(labels(targeted)).toContain('Relics 5/6');
  });

  describe('equipment pass grade', () => {
    afterEach(() => {
      pinned.score = null;
    });

    it('opens no score gap at grade A or better', () => {
      pinned.score = 70;
      expect(open(make())).not.toContain('relics');
      pinned.score = 95;
      expect(open(make())).not.toContain('relics');
    });

    it('keeps the level gap open on a low level character with perfect relics', () => {
      pinned.score = 100;
      expect(open(make({ level: 20 }))).toEqual(['level']);
    });

    it('opens the score gap below grade A', () => {
      pinned.score = 69;
      expect(open(make())).toContain('relics');
    });

    it('reads the gear alone, whatever item is equipped beside it', () => {
      pinned.score = 90;
      expect(open(make({ lightConePreferences: ['another'] }))).not.toContain('relics');
      pinned.score = 60;
      expect(labels(make({ lightConePreferences: ['cone'] }))).toEqual(['Relics B']);
    });
  });
});
