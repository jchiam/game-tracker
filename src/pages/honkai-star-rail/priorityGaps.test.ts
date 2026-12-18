import { describe, it, expect } from 'vitest';
import { HSR_GAP_RULES as RULES, HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';
import type { HsrTrackedCharacter as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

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
  lightConeSuperimposition: 1,
  lightConePreferences: [],
  relics: { head: null, hands: null, body: null, feet: null, sphere: null, rope: null },
  buildPreferences: { mainStats: { body: [], feet: [], sphere: [], rope: [] }, subStats: [] },
  ...over,
});

describe('HSR gap rules', () => {
  it('has no gap for a maxed character at superimposition 1 with no build preferences', () => {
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
});
