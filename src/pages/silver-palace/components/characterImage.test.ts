import { describe, it, expect } from 'vitest';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';

const base = '/assets/silver-palace/characters/detective.webp';
const male = '/assets/silver-palace/characters/detective--male.webp';
const female = '/assets/silver-palace/characters/detective--female.webp';

const detective = {
  imageUrl: base,
  variants: [
    { id: 'male', label: 'Male', imageUrl: male },
    { id: 'female', label: 'Female', imageUrl: female },
  ],
};

describe('resolveCharacterImage', () => {
  it('returns the chosen variant image', () => {
    expect(resolveCharacterImage(detective, 'male')).toBe(male);
    expect(resolveCharacterImage(detective, 'female')).toBe(female);
  });

  it('returns the first variant image when no variant is chosen', () => {
    expect(resolveCharacterImage(detective, null)).toBe(male);
  });

  it('returns the first variant image for a stale variant id', () => {
    expect(resolveCharacterImage(detective, 'hugin')).toBe(male);
  });

  it('returns the base image when the character has no variants', () => {
    expect(resolveCharacterImage({ imageUrl: base, variants: null }, 'male')).toBe(base);
    expect(resolveCharacterImage({ imageUrl: base, variants: [] }, 'male')).toBe(base);
  });
});
