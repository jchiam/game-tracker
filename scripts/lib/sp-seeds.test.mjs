// Unit tests for the Silver Palace seed rules, including the committed seeds.
import { describe, it, expect } from 'vitest';
import {
  assertNoRemovals,
  byRarityThenName,
  characterAssets,
  missingIds,
  motiveAssets,
  toCatalogCharacters,
  toCatalogMotives,
  validateCharacterSeed,
  validateMotiveSeed,
} from './sp-seeds.mjs';
import characterSeed from '../seeds/sp-characters.json';
import motiveSeed from '../seeds/sp-motives.json';

const CHARACTERS = 'sp-characters.json';
const MOTIVES = 'sp-motives.json';

const character = (over) => ({
  id: 'new-face',
  name: 'New Face',
  rarity: 5,
  attribute: 'Ignis',
  identity: 'Hero',
  combatStyle: null,
  imageSource: 'https://example.com/new-face.webp',
  note: 'test',
  ...over,
});
const variant = (over) => ({
  id: 'male',
  label: 'Male',
  imageSource: 'https://example.com/male.webp',
  ...over,
});
const pair = () => [variant(), variant({ id: 'female', label: 'Female' })];
const motive = (over) => ({
  id: 'the-new-mystery',
  name: 'The New Mystery',
  rarity: 3,
  identity: 'Witness',
  imageSource: null,
  ...over,
});
const crop = { left: 10, top: 20, width: 300, height: 400 };

const paths = {
  character: (id) => `/assets/c/${id}.webp`,
  variant: (id, variantId) => `/assets/c/${id}--${variantId}.webp`,
  motive: (id) => `/assets/m/${id}.webp`,
};

describe('validateCharacterSeed', () => {
  it('normalises an entry, dropping the note and defaulting crop and variants to null', () => {
    expect(
      validateCharacterSeed([character({ name: ' New Face ' })], { label: CHARACTERS }),
    ).toEqual([
      {
        id: 'new-face',
        name: 'New Face',
        rarity: 5,
        attribute: 'Ignis',
        identity: 'Hero',
        combatStyle: null,
        imageSource: 'https://example.com/new-face.webp',
        crop: null,
        variants: null,
      },
    ]);
  });

  it('keeps a crop, a Combat Style, a null image and the variants', () => {
    const [entry] = validateCharacterSeed(
      [
        character({
          crop,
          combatStyle: 'Striker',
          imageSource: null,
          variants: [
            variant({ label: ' Male ', crop }),
            variant({ id: 'female', label: 'Female' }),
          ],
        }),
      ],
      { label: CHARACTERS },
    );
    expect(entry).toMatchObject({ crop, combatStyle: 'Striker', imageSource: null });
    expect(entry.variants).toEqual([
      { id: 'male', label: 'Male', imageSource: 'https://example.com/male.webp', crop },
      { id: 'female', label: 'Female', imageSource: 'https://example.com/male.webp', crop: null },
    ]);
  });

  it('rejects a seed that is not an array', () => {
    expect(() => validateCharacterSeed({ entries: [] }, { label: CHARACTERS })).toThrow(
      'sp-characters.json: seed must be a JSON array',
    );
  });

  it.each([
    ['a missing name', { name: '' }, 'missing required field "name"'],
    ['a missing attribute', { attribute: undefined }, 'missing required field "attribute"'],
    ['a missing identity', { identity: null }, 'missing required field "identity"'],
    ['an id that is not kebab-case', { id: 'New Face' }, 'id must be a kebab-case slug'],
    ['a rarity outside 4 and 5', { rarity: 3 }, 'rarity must be 4 or 5'],
    ['a rarity given as text', { rarity: '5' }, 'rarity must be 4 or 5'],
    ['a missing combatStyle', { combatStyle: undefined }, 'combatStyle must be'],
    ['an empty combatStyle', { combatStyle: ' ' }, 'combatStyle must be'],
    ['a non-https image', { imageSource: 'http://example.com/a.webp' }, 'imageSource must be'],
    [
      'a missing imageSource',
      { imageSource: undefined },
      'imageSource must be an https URL or null',
    ],
    ['a crop with a zero side', { crop: { ...crop, width: 0 } }, 'crop must be { left, top'],
    ['a crop with a fraction', { crop: { ...crop, left: 1.5 } }, 'crop must be { left, top'],
    ['a single variant', { variants: [variant()] }, 'variants must list at least two variants'],
    ['variants that are not a list', { variants: { male: variant() } }, 'at least two variants'],
    ['a repeated variant id', { variants: [variant(), variant()] }, '(male): duplicate variant id'],
    [
      'a variant id that is not kebab-case',
      { variants: [variant({ id: 'Male' }), variant()] },
      'variants[0]: id must be a kebab-case slug',
    ],
    [
      'a variant with an empty label',
      { variants: [variant({ label: ' ' }), variant({ id: 'female' })] },
      'label must be a non-empty string',
    ],
    [
      'a variant with no image',
      { variants: [variant({ imageSource: null }), variant({ id: 'female' })] },
      'imageSource must be an https URL',
    ],
    [
      'a variant with a malformed crop',
      { variants: [variant({ crop: { left: 0 } }), variant({ id: 'female' })] },
      'crop must be { left, top',
    ],
  ])('rejects an entry with %s', (_what, over, message) => {
    expect(() => validateCharacterSeed([character(over)], { label: CHARACTERS })).toThrow(message);
  });

  it('rejects a duplicate id', () => {
    expect(() => validateCharacterSeed([character(), character()], { label: CHARACTERS })).toThrow(
      'sp-characters.json entry 1 (new-face): duplicate id',
    );
  });

  it('names the seed and the entry in the error', () => {
    expect(() =>
      validateCharacterSeed([character(), character({ id: 'other', rarity: 6 })], {
        label: CHARACTERS,
      }),
    ).toThrow('sp-characters.json entry 1 (other): rarity must be 4 or 5');
    expect(() => validateCharacterSeed([null], { label: CHARACTERS })).toThrow(
      'sp-characters.json entry 0: entry must be an object',
    );
  });
});

describe('validateMotiveSeed', () => {
  it('normalises an entry', () => {
    expect(validateMotiveSeed([motive({ note: 'x', crop })], { label: MOTIVES })).toEqual([
      {
        id: 'the-new-mystery',
        name: 'The New Mystery',
        rarity: 3,
        identity: 'Witness',
        imageSource: null,
        crop,
      },
    ]);
  });

  it('rejects a seed that is not an array', () => {
    expect(() => validateMotiveSeed(null, { label: MOTIVES })).toThrow(
      'sp-motives.json: seed must be a JSON array',
    );
  });

  it.each([
    ['a missing identity', { identity: '' }, 'missing required field "identity"'],
    ['a rarity outside 3 to 5', { rarity: 2 }, 'rarity must be 3 or 4 or 5'],
    ['an id that is not kebab-case', { id: 'the_new_mystery' }, 'id must be a kebab-case slug'],
    ['a non-https image', { imageSource: 'ftp://example.com/a' }, 'imageSource must be'],
    ['a malformed crop', { crop: [] }, 'crop must be { left, top'],
  ])('rejects an entry with %s', (_what, over, message) => {
    expect(() => validateMotiveSeed([motive(over)], { label: MOTIVES })).toThrow(message);
  });

  it('rejects a duplicate id even when the names differ', () => {
    expect(() =>
      validateMotiveSeed([motive(), motive({ name: 'Another' })], { label: MOTIVES }),
    ).toThrow('sp-motives.json entry 1 (the-new-mystery): duplicate id');
  });
});

describe('removal guard', () => {
  const existing = [{ id: 'alf' }, { id: 'rex' }, { id: 'feys' }];
  const next = [{ id: 'rex' }, { id: 'susan' }];
  const guard = (over) =>
    assertNoRemovals({ kind: 'Character', label: CHARACTERS, existing, next, ...over });

  it('lists the committed ids the seed lacks', () => {
    expect(missingIds(existing, next)).toEqual(['alf', 'feys']);
    expect(missingIds(existing, [...existing, { id: 'new' }])).toEqual([]);
  });

  it('aborts naming the ids and the seed', () => {
    expect(() => guard()).toThrow(
      'Character ids would be removed: alf, feys. Tracked rows key on these ids. ' +
        'Restore them in sp-characters.json, or re-run with --allow-removals if the removal is deliberate.',
    );
  });

  it('passes with --allow-removals and reports what is dropped', () => {
    expect(guard({ allowRemovals: true })).toEqual(['alf', 'feys']);
  });

  it('passes when nothing is removed', () => {
    expect(guard({ next: [...existing, { id: 'susan' }] })).toEqual([]);
  });
});

describe('catalog mapping', () => {
  it('orders by rarity descending, then name, then id', () => {
    const sorted = [
      { id: 'b', name: 'Beta', rarity: 4 },
      { id: 'same-alt', name: 'Same', rarity: 5 },
      { id: 'a', name: 'Alpha', rarity: 4 },
      { id: 'same', name: 'Same', rarity: 5 },
      { id: 'z', name: 'Zed', rarity: 3 },
    ].sort(byRarityThenName);
    expect(sorted.map((entry) => entry.id)).toEqual(['same', 'same-alt', 'a', 'b', 'z']);
  });

  it('maps characters to catalog entries with asset paths', () => {
    const seed = validateCharacterSeed(
      [character({ id: 'four', name: 'Four', rarity: 4 }), character({ variants: pair(), crop })],
      { label: CHARACTERS },
    );
    expect(toCatalogCharacters(seed, paths)).toEqual([
      {
        id: 'new-face',
        name: 'New Face',
        rarity: 5,
        attribute: 'Ignis',
        identity: 'Hero',
        combatStyle: null,
        imageUrl: '/assets/c/new-face.webp',
        variants: [
          { id: 'male', label: 'Male', imageUrl: '/assets/c/new-face--male.webp' },
          { id: 'female', label: 'Female', imageUrl: '/assets/c/new-face--female.webp' },
        ],
      },
      {
        id: 'four',
        name: 'Four',
        rarity: 4,
        attribute: 'Ignis',
        identity: 'Hero',
        combatStyle: null,
        imageUrl: '/assets/c/four.webp',
        variants: null,
      },
    ]);
  });

  it('maps Motives to catalog entries with asset paths', () => {
    const seed = validateMotiveSeed([motive()], { label: MOTIVES });
    expect(toCatalogMotives(seed, paths)).toEqual([
      {
        id: 'the-new-mystery',
        name: 'The New Mystery',
        rarity: 3,
        identity: 'Witness',
        imageUrl: '/assets/m/the-new-mystery.webp',
      },
    ]);
  });

  it('lists a character portrait and each variant as assets', () => {
    const seed = validateCharacterSeed([character({ variants: pair(), crop })], {
      label: CHARACTERS,
    });
    expect(characterAssets(seed, paths)).toEqual([
      {
        id: 'new-face',
        localPath: '/assets/c/new-face.webp',
        label: 'Portrait for New Face',
        imageSource: 'https://example.com/new-face.webp',
        crop,
      },
      {
        id: 'new-face--male',
        localPath: '/assets/c/new-face--male.webp',
        label: 'Portrait for New Face (Male)',
        imageSource: 'https://example.com/male.webp',
        crop: null,
      },
      {
        id: 'new-face--female',
        localPath: '/assets/c/new-face--female.webp',
        label: 'Portrait for New Face (Female)',
        imageSource: 'https://example.com/male.webp',
        crop: null,
      },
    ]);
  });

  it('lists each Motive as an asset, with a null source when none is known', () => {
    const seed = validateMotiveSeed([motive()], { label: MOTIVES });
    expect(motiveAssets(seed, paths)).toEqual([
      {
        id: 'the-new-mystery',
        localPath: '/assets/m/the-new-mystery.webp',
        label: 'Art for Motive The New Mystery (the-new-mystery)',
        imageSource: null,
        crop: null,
      },
    ]);
  });
});

describe('committed seeds', () => {
  const characters = validateCharacterSeed(characterSeed, { label: CHARACTERS });
  const motives = validateMotiveSeed(motiveSeed, { label: MOTIVES });

  it('are valid and not empty, with unique ids', () => {
    expect(characters.length).toBeGreaterThan(0);
    expect(motives.length).toBeGreaterThan(0);
    expect(new Set(characters.map((c) => c.id)).size).toBe(characters.length);
    expect(new Set(motives.map((m) => m.id)).size).toBe(motives.length);
  });

  it('give every Motive an Identity some character has', () => {
    const identities = new Set(characters.map((c) => c.identity));
    const unreachable = motives.filter((m) => !identities.has(m.identity)).map((m) => m.id);
    expect(unreachable).toEqual([]);
  });

  it('give the Detective a male then a female variant, and the male image as its own', () => {
    const detective = characters.find((c) => c.id === 'detective');
    expect(detective.variants.map(({ id, label }) => [id, label])).toEqual([
      ['male', 'Male'],
      ['female', 'Female'],
    ]);
    expect(detective.imageSource).toBe(detective.variants[0].imageSource);
    expect(detective.crop).toEqual(detective.variants[0].crop);
  });

  it('leave Combat Style unset on every character', () => {
    expect(characters.filter((c) => c.combatStyle !== null)).toEqual([]);
  });
});
