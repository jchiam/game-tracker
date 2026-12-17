import { describe, it, expect } from 'vitest';
import {
  formatMotiveRank,
  formatPsyche,
  getAttributeBadge,
  getIdentityBadge,
  getRarityBadge,
} from '@/pages/silver-palace/components/characterBadges';

describe('characterBadges', () => {
  it('maps every known Reactor Attribute to a lowercase modifier with the verbatim label', () => {
    for (const attribute of [
      'Ignis',
      'Glacies',
      'Fulmen',
      'Gravitas',
      'Radiatio',
      'Alba',
      'Ferrugo',
    ]) {
      expect(getAttributeBadge(attribute)).toEqual({
        label: attribute,
        modifier: attribute.toLowerCase(),
      });
    }
  });

  it('maps every known Identity to a lowercase modifier with the verbatim label', () => {
    for (const identity of ['Hero', 'Guardian', 'Outlaw', 'Victim', 'Saviour', 'Witness']) {
      expect(getIdentityBadge(identity)).toEqual({
        label: identity,
        modifier: identity.toLowerCase(),
      });
    }
  });

  it('falls back to the neutral modifier for an unknown value, keeping the raw label', () => {
    expect(getAttributeBadge('Umbra')).toEqual({ label: 'Umbra', modifier: 'unknown' });
    expect(getIdentityBadge('Savior')).toEqual({ label: 'Savior', modifier: 'unknown' });
    expect(getAttributeBadge('')).toEqual({ label: '', modifier: 'unknown' });
  });

  it('never treats an Identity as an Attribute or the reverse', () => {
    expect(getAttributeBadge('Hero').modifier).toBe('unknown');
    expect(getIdentityBadge('Ignis').modifier).toBe('unknown');
  });

  it('renders rarity 5 and 4 with star labels and numeric modifiers', () => {
    expect(getRarityBadge(5)).toEqual({ label: '5★', modifier: '5' });
    expect(getRarityBadge(4)).toEqual({ label: '4★', modifier: '4' });
  });

  it('renders an out-of-range rarity with the neutral modifier', () => {
    expect(getRarityBadge(3)).toEqual({ label: '3★', modifier: 'unknown' });
  });

  it('formats Psyche with the P prefix and Motive rank with the R prefix', () => {
    expect(formatPsyche(0)).toBe('P0');
    expect(formatPsyche(6)).toBe('P6');
    expect(formatMotiveRank(1)).toBe('R1');
    expect(formatMotiveRank(5)).toBe('R5');
  });
});
