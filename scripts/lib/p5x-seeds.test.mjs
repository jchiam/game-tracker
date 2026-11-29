// Unit tests for the P5X persona overlay seed rules.
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { validatePersonaSeed, renderPersonaIcon, findPrefixCollisions } from './p5x-seeds.mjs';

const label = 'scripts/seeds/p5x-personas.json';
const required = ['id', 'name', 'rarity', 'role', 'element'];
const entry = (over = {}) => ({
  id: 'vasuki',
  name: 'Vasuki',
  rarity: 5,
  role: 'Debuffer',
  element: 'Gun',
  imageSource: 'https://example.com/vasuki.webp',
  note: '',
  ...over,
});

describe('validatePersonaSeed', () => {
  it('returns a seed without crops unchanged', () => {
    const seed = [entry()];
    expect(validatePersonaSeed(seed, { label, required })).toBe(seed);
  });

  it('accepts a well-formed crop box', () => {
    const seed = [entry({ crop: { left: 0, top: 150, size: 300 } })];
    expect(validatePersonaSeed(seed, { label, required })).toBe(seed);
  });

  it('applies the shared overlay rules (any rarity 1–5)', () => {
    expect(() => validatePersonaSeed([entry({ rarity: 6 })], { label, required })).toThrow(
      /rarity must be/,
    );
    expect(() => validatePersonaSeed([entry({ role: '' })], { label, required })).toThrow(
      /missing required field "role"/,
    );
  });

  it.each([
    ['null', null],
    ['a missing field', { left: 0, top: 0 }],
    ['a negative offset', { left: -1, top: 0, size: 10 }],
    ['a fractional value', { left: 0, top: 0.5, size: 10 }],
    ['a zero size', { left: 0, top: 0, size: 0 }],
  ])('rejects a crop with %s, naming the entry', (_, crop) => {
    expect(() => validatePersonaSeed([entry({ crop })], { label, required })).toThrow(
      `${label} entry (vasuki): crop must be`,
    );
  });
});

describe('renderPersonaIcon', () => {
  // 40×20 image: left half red, right half blue.
  const source = () =>
    sharp({ create: { width: 40, height: 20, channels: 3, background: '#ff0000' } })
      .composite([
        {
          input: { create: { width: 20, height: 20, channels: 3, background: '#0000ff' } },
          left: 20,
          top: 0,
        },
      ])
      .png()
      .toBuffer();

  it('renders a 256² WebP', async () => {
    const meta = await sharp(await renderPersonaIcon(await source())).metadata();
    expect(meta).toMatchObject({ format: 'webp', width: 256, height: 256 });
  });

  it('cuts the crop box out before resizing', async () => {
    const out = await renderPersonaIcon(await source(), { left: 20, top: 0, size: 20 });
    const { data } = await sharp(out).raw().toBuffer({ resolveWithObject: true });
    const [r, , b] = data;
    expect(b).toBeGreaterThan(200);
    expect(r).toBeLessThan(50);
  });
});

describe('findPrefixCollisions', () => {
  it('flags a seed id that is a hyphen-segment prefix of a fetched id', () => {
    expect(findPrefixCollisions(['kushinada-hime', 'vishnu'], ['kushinada'])).toEqual([
      { seedId: 'kushinada', fetchedId: 'kushinada-hime' },
    ]);
  });

  it('flags a fetched id that is a hyphen-segment prefix of a seed id', () => {
    expect(findPrefixCollisions(['pixie'], ['pixie-x'])).toEqual([
      { seedId: 'pixie-x', fetchedId: 'pixie' },
    ]);
  });

  it('ignores exact matches and plain string prefixes', () => {
    expect(findPrefixCollisions(['vasuki', 'kushinadahime'], ['vasuki', 'kushinada'])).toEqual([]);
  });
});
