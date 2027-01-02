import { describe, it, expect } from 'vitest';
import { gapKind } from '@/utils/buildPriority';
import { R1999_GAP_RULES as RULES, R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';
import type { R1999TrackedArcanist as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'regulus',
  sourceId: 'regulus',
  name: 'Regulus',
  afflatus: 'Star',
  damageType: 'Mental',
  imageUrl: '/assets/regulus.webp',
  hasEuphoria: false,
  isFavorited: false,
  level: 60,
  portraitLevel: 0,
  resonanceLevel: 10,
  euphoriaStage: 0,
  psychubeName: 'Brave New World',
  psychubeLevel: 60,
  psychubeAmplification: 5,
  psychubePreferences: [],
  ...over,
});

describe('R1999 gap rules', () => {
  it('has no gap at portrait 0 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('opens no euphoria gap for an arcanist without euphoria', () => {
    expect(open(make({ euphoriaStage: 0 }))).not.toContain('euphoria');
  });

  it('opens the euphoria gap for an arcanist that has it', () => {
    expect(labels(make({ hasEuphoria: true, euphoriaStage: 2 }))).toEqual(['Euphoria 2/4']);
  });

  it('closes the resonance gap at the recommended stop', () => {
    expect(labels(make({ resonanceLevel: 9 }))).toEqual(['Resonance 9/10']);
    expect(open(make({ resonanceLevel: 15 }))).toEqual([]);
  });

  it('counts a missing psychube as one gap', () => {
    expect(open(make({ psychubeName: null, psychubeLevel: 1, psychubeAmplification: 1 }))).toEqual([
      'psychube',
    ]);
  });

  it('opens an amplification gap below A5', () => {
    expect(labels(make({ psychubeAmplification: 1 }))).toEqual(['Amplify 1/5']);
    expect(labels(make({ psychubeAmplification: 4 }))).toEqual(['Amplify 4/5']);
  });

  it('opens no gap for a psychube that is not preferred', () => {
    expect(open(make({ psychubePreferences: ['Hopscotch'] }))).toEqual([]);
  });

  it('opens level gaps below their caps', () => {
    expect(labels(make({ level: 40, psychubeLevel: 30 }))).toEqual([
      'Lv 40/60',
      'Psychube Lv 30/60',
    ]);
  });

  it('resolves a face image', () => {
    expect(R1999_PRIORITY_CONFIG.resolveImage(make())).toContain('regulus.webp');
  });

  it('gives every rule its gap kind', () => {
    expect(Object.fromEntries(RULES.map((r) => [r.id, gapKind(r, make())]))).toEqual({
      level: 'finite',
      resonance: 'finite',
      euphoria: 'finite',
      psychube: 'blocked',
      psychubeLevel: 'finite',
      psychubeAmplification: 'finite',
    });
  });
});
