// Unit tests for the Silver Palace catalog codegen and its read-back, including
// the committed catalogs against the committed seeds.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  CHARACTER_SEED_LABEL,
  MOTIVE_SEED_LABEL,
  PATHS,
  generateCharactersTs,
  generateMotivesTs,
  parseCatalogEntries,
  readCommittedCatalog,
} from './sp-codegen.mjs';
import {
  assertNoRemovals,
  toCatalogCharacters,
  toCatalogMotives,
  validateCharacterSeed,
  validateMotiveSeed,
} from './sp-seeds.mjs';
import characterSeed from '../seeds/sp-characters.json';
import motiveSeed from '../seeds/sp-motives.json';

const CHARACTERS_TS = 'src/data/silver-palace/characters.ts';
const MOTIVES_TS = 'src/data/silver-palace/motives.ts';
const committed = (path) => readFileSync(resolve(process.cwd(), path), 'utf-8');

const character = (over) => ({
  id: 'new-face',
  name: 'New Face',
  rarity: 5,
  attribute: 'Ignis',
  identity: 'Hero',
  combatStyle: null,
  imageUrl: PATHS.character('new-face'),
  variants: null,
  ...over,
});
const motive = (over) => ({
  id: 'the-new-mystery',
  name: 'The New Mystery',
  rarity: 3,
  identity: 'Witness',
  imageUrl: PATHS.motive('the-new-mystery'),
  ...over,
});
const withVariants = character({
  id: 'two-faced',
  name: 'Two-Faced',
  variants: [
    { id: 'male', label: 'Male', imageUrl: PATHS.variant('two-faced', 'male') },
    { id: 'female', label: 'Female', imageUrl: PATHS.variant('two-faced', 'female') },
  ],
});

describe('generated files', () => {
  it('carry a banner that names the seed and the script, and no workflow', () => {
    const [first, second] = generateCharactersTs([character()]).split('\n');
    expect(first).toContain(CHARACTER_SEED_LABEL);
    expect(first).toContain('do not edit manually');
    expect(second).toBe('// Run `node scripts/update-sp-data.mjs` to update.');
    expect(generateMotivesTs([motive()]).split('\n')[0]).toContain(MOTIVE_SEED_LABEL);
  });

  it('group entries under a rarity comment, highest rarity first', () => {
    const text = generateMotivesTs([
      motive({ id: 'five', name: 'Five', rarity: 5 }),
      motive({ id: 'four', name: 'Four', rarity: 4 }),
      motive(),
    ]);
    const order = ['// 5-Stars', "id: 'five'", '// 4-Stars', "id: 'four'", '// 3-Stars'];
    const at = order.map((piece) => text.indexOf(piece));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('leave out the comment of a rarity that has no entry', () => {
    expect(generateCharactersTs([character()])).not.toContain('// 4-Stars');
  });

  it('write variants as a list, and null for a character with one form', () => {
    const text = generateCharactersTs([character(), withVariants]);
    expect(text).toContain('    variants: null,');
    expect(text).toContain(
      "        imageUrl: '/assets/silver-palace/characters/two-faced--female.webp',",
    );
  });
});

describe('parseCatalogEntries', () => {
  it('reads back every entry the generator wrote, variants not counted', () => {
    const text = generateCharactersTs([character(), withVariants]);
    expect(parseCatalogEntries(text, CHARACTERS_TS)).toEqual([
      { id: 'new-face', name: 'New Face' },
      { id: 'two-faced', name: 'Two-Faced' },
    ]);
  });

  it('reads a name that holds a quote', () => {
    const text = generateMotivesTs([motive({ name: "The Fool's Mystery" })]);
    expect(parseCatalogEntries(text, MOTIVES_TS)).toEqual([
      { id: 'the-new-mystery', name: "The Fool's Mystery" },
    ]);
  });

  it('reads an empty catalog as no entries', () => {
    expect(parseCatalogEntries(generateMotivesTs([]), MOTIVES_TS)).toEqual([]);
  });

  it('throws, naming the file, when an entry is not in the generated shape', () => {
    // A double-quoted id is what a different formatter setting would leave.
    const text = generateMotivesTs([motive(), motive({ id: 'second', name: 'Second' })]).replace(
      "id: 'second'",
      'id: "second"',
    );
    expect(() => parseCatalogEntries(text, MOTIVES_TS)).toThrow(
      /src\/data\/silver-palace\/motives\.ts: read 1 id\/name pairs but the file holds 2 entries/,
    );
  });

  it('throws when no entry can be read from a file that holds some', () => {
    const text = generateMotivesTs([motive()]).replace(/name: /g, 'title: ');
    expect(() => parseCatalogEntries(text, MOTIVES_TS)).toThrow(/read 0 id\/name pairs/);
  });

  it('feeds the removal guard: a seed that lost a committed id aborts', () => {
    const existing = parseCatalogEntries(
      generateMotivesTs([motive(), motive({ id: 'second', name: 'Second' })]),
      MOTIVES_TS,
    );
    expect(() =>
      assertNoRemovals({
        kind: 'Motive',
        label: MOTIVE_SEED_LABEL,
        existing,
        next: [motive()],
      }),
    ).toThrow(/second/);
  });
});

describe('readCommittedCatalog', () => {
  const failing = (code) => async () => {
    throw Object.assign(new Error(code), { code });
  };

  it('reads a file that does not exist as an empty catalog', async () => {
    await expect(readCommittedCatalog(MOTIVES_TS, MOTIVES_TS, failing('ENOENT'))).resolves.toEqual(
      [],
    );
  });

  it('rethrows any other read error', async () => {
    await expect(readCommittedCatalog(MOTIVES_TS, MOTIVES_TS, failing('EACCES'))).rejects.toThrow(
      'EACCES',
    );
  });

  it('parses the file the reader returns, asking for it by path', async () => {
    const read = async (path) => {
      expect(path).toBe(MOTIVES_TS);
      return generateMotivesTs([motive()]);
    };
    await expect(readCommittedCatalog(MOTIVES_TS, MOTIVES_TS, read)).resolves.toEqual([
      { id: 'the-new-mystery', name: 'The New Mystery' },
    ]);
  });

  it('aborts on a file that is there but not in the generated shape', async () => {
    const read = async () => generateMotivesTs([motive()]).replace(/name: /g, 'title: ');
    await expect(readCommittedCatalog(MOTIVES_TS, MOTIVES_TS, read)).rejects.toThrow(
      /read 0 id\/name pairs/,
    );
  });
});

describe('committed catalogs', () => {
  const characters = toCatalogCharacters(
    validateCharacterSeed(characterSeed, { label: CHARACTER_SEED_LABEL }),
    PATHS,
  );
  const motives = toCatalogMotives(
    validateMotiveSeed(motiveSeed, { label: MOTIVE_SEED_LABEL }),
    PATHS,
  );

  // A seed edited without a rerun of the script, or a catalog edited by hand,
  // fails here.
  it('are exactly what the script generates from the committed seeds', () => {
    expect(committed(CHARACTERS_TS)).toBe(generateCharactersTs(characters));
    expect(committed(MOTIVES_TS)).toBe(generateMotivesTs(motives));
  });

  it('read back to the ids of the seeds', () => {
    const ids = (entries) => entries.map((e) => e.id).sort();
    expect(ids(parseCatalogEntries(committed(CHARACTERS_TS), CHARACTERS_TS))).toEqual(
      ids(characters),
    );
    expect(ids(parseCatalogEntries(committed(MOTIVES_TS), MOTIVES_TS))).toEqual(ids(motives));
  });

  it('hold the launch counts', () => {
    expect(characters).toHaveLength(20);
    expect(motives).toHaveLength(71);
  });
});
