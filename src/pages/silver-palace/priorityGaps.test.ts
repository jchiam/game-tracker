import { describe, it, expect } from 'vitest';
import { SP_GAP_RULES as RULES, SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';
import type { SpTrackedCharacter as T } from '@/types';

const open = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.id);
const labels = (e: T) => RULES.filter((r) => r.isOpen(e)).map((r) => r.label(e));

const make = (over: Partial<T> = {}): T => ({
  id: 'rex',
  name: 'Rex',
  rarity: 5,
  attribute: 'Fulmen',
  identity: 'Hero',
  combatStyle: 'Duelist',
  imageUrl: '/assets/silver-palace/characters/rex.webp',
  variants: null,
  isFavorited: false,
  level: 80,
  psyche: 0,
  avatarVariant: null,
  motiveId: 'motive',
  motiveLevel: 80,
  motiveRank: 1,
  motivePreferences: [],
  ...over,
});

describe('SP gap rules', () => {
  it('has no gap at psyche 0 and Motive rank 1 when all else is maxed', () => {
    expect(open(make())).toEqual([]);
  });

  it('counts a missing Motive as one gap', () => {
    expect(open(make({ motiveId: null, motiveLevel: 1 }))).toEqual(['motive']);
  });

  it('opens level gaps below their caps', () => {
    expect(labels(make({ level: 45, motiveLevel: 20 }))).toEqual(['Lv 45/80', 'Motive Lv 20/80']);
  });

  it('resolves the chosen Avatar Variant portrait', () => {
    const variants = [
      { id: 'male', label: 'Male', imageUrl: '/assets/silver-palace/characters/rex--male.webp' },
      {
        id: 'female',
        label: 'Female',
        imageUrl: '/assets/silver-palace/characters/rex--female.webp',
      },
    ];
    expect(SP_PRIORITY_CONFIG.resolveImage(make())).toContain('rex.webp');
    expect(SP_PRIORITY_CONFIG.resolveImage(make({ variants, avatarVariant: 'female' }))).toContain(
      'rex--female.webp',
    );
  });
});
