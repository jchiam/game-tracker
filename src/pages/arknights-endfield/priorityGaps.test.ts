import { describe, it, expect } from 'vitest';
import { gapKind } from '@/utils/buildPriority';
import { AE_GAP_RULES as RULES, AE_PRIORITY_CONFIG } from '@/pages/arknights-endfield/priorityGaps';
import type { AeTrackedOperator as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'ember',
  name: 'Ember',
  rarity: 6,
  class: 'Defender',
  element: 'Heat',
  weapon: 'Greatsword',
  imageUrl: '/assets/arknights-endfield/operators/ember.webp',
  isFavorited: false,
  level: 90,
  phase: 5,
  skillsMaxed: true,
  weaponName: 'Blade',
  weaponLevel: 90,
  weaponPreferences: [],
  ...over,
});

describe('AE gap rules', () => {
  it('has no gap for a fully invested operator', () => {
    expect(open(make())).toEqual([]);
  });

  it('counts an operator with no weapon as one weapon gap, not two', () => {
    expect(open(make({ weaponName: null, weaponLevel: 1 }))).toEqual(['weapon']);
  });

  it('opens exactly the skills gap when only skills are pending', () => {
    expect(open(make({ skillsMaxed: false }))).toEqual(['skills']);
  });

  it('opens level, phase, and weapon level gaps below their caps', () => {
    expect(labels(make({ level: 45, phase: 3, weaponLevel: 60 }))).toEqual([
      'Lv 45/90',
      'Phase 3/5',
      'Weapon Lv 60/90',
    ]);
  });

  it('resolves a face image and names the Squads tab', () => {
    expect(AE_PRIORITY_CONFIG.resolveImage(make())).toContain('ember.webp');
    expect(AE_PRIORITY_CONFIG.nouns.partiesTab).toBe('Squads');
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      phase: 'finite',
      skills: 'finite',
      weapon: 'blocked',
      weaponLevel: 'finite',
    });
  });
});
