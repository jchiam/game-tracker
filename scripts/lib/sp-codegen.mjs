// Catalog codegen for the Silver Palace update script: the text of the three
// generated files, and the read-back of a previously generated file that the
// removal guard and the diff depend on. The one file read takes its reader as
// an argument, so all of it is unit-tested.

import { readFile } from 'fs/promises';
import { jsStr, generatedHeader } from './pipeline.mjs';

export const PATHS = {
  character: (id) => `/assets/silver-palace/characters/${id}.webp`,
  variant: (id, variantId) => `/assets/silver-palace/characters/${id}--${variantId}.webp`,
  motive: (id) => `/assets/silver-palace/motives/${id}.webp`,
  implementSet: (id) => `/assets/silver-palace/implement-sets/${id}.webp`,
};

/**
 * The generated catalog files, relative to the repo root: the only files the
 * update script writes. The hand-maintained slot model
 * (src/data/silver-palace/implements.ts) is deliberately not one of them.
 */
export const CATALOG_FILES = {
  characters: 'src/data/silver-palace/characters.ts',
  motives: 'src/data/silver-palace/motives.ts',
  implementSets: 'src/data/silver-palace/implementSets.ts',
};

export const CHARACTER_SEED_LABEL = 'scripts/seeds/sp-characters.json';
export const MOTIVE_SEED_LABEL = 'scripts/seeds/sp-motives.json';
export const IMPLEMENT_SET_SEED_LABEL = 'scripts/seeds/sp-implement-sets.json';

const SCRIPT_NAME = 'update-sp-data.mjs';
const SOURCES =
  'curated seed; launch data read from Prydwen and cross-checked against the Silver Palace Fandom wiki and silverpalacegame.wiki; images from silverpalacegame.wiki';

/**
 * Reads the id/name pairs out of a previously generated catalog, for the
 * removal guard and the diff. Fails closed: every entry the generator emits
 * opens with a `{` on its own line at two spaces, and if the pairs read do not
 * account for each of them the file is not in the generated shape (hand-edited,
 * reformatted, or the generator changed) and this throws, naming the file.
 * Returning a short list instead would let the removal guard pass a run that
 * drops committed ids.
 */
export function parseCatalogEntries(content, label) {
  const entries = [];
  // Matches the id (always a single-quoted slug) and name (single- or
  // double-quoted, per jsStr's Prettier-stable quoting) formatEntry emits. A
  // variant object has no name, so it never matches.
  const regex = /id:\s*'([^']+)'[^}]*?name:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/gs;
  let match;
  while ((match = regex.exec(content)) !== null) {
    entries.push({ id: match[1], name: match[3].replace(/\\(.)/g, '$1') });
  }
  const expected = (content.match(/^ {2}\{$/gm) ?? []).length;
  if (entries.length !== expected) {
    throw new Error(
      `${label}: read ${entries.length} id/name pairs but the file holds ${expected} entries. ` +
        'The file is not in the generated shape, so the removal guard cannot be trusted. ' +
        `Restore it from git and rerun \`node scripts/${SCRIPT_NAME}\`.`,
    );
  }
  return entries;
}

/**
 * Reads a previously generated catalog file for the removal guard and the
 * diff. A file that does not exist is an empty catalog (the first run); any
 * other read error, and a file not in the generated shape, aborts the run.
 */
export async function readCommittedCatalog(tsPath, label, read = readFile) {
  let content;
  try {
    content = await read(tsPath, 'utf-8');
  } catch (e) {
    if (e?.code === 'ENOENT') return [];
    throw e;
  }
  return parseCatalogEntries(content, label);
}

// The two banner lines of a generated file. The shared banner's second line
// points at a GitHub Actions workflow, and this game has none.
const banner = (seedLabel) => [
  generatedHeader(`${seedLabel} (${SOURCES})`, SCRIPT_NAME)[0],
  `// Run \`node scripts/${SCRIPT_NAME}\` to update.`,
];

export function generateCharactersTs(characters) {
  const lines = [
    ...banner(CHARACTER_SEED_LABEL),
    '',
    '/** One selectable portrait of a character that has more than one form (the Detective). */',
    'export interface SpCharacterVariant {',
    '  /** Kebab-case key stored on the tracked row (`avatarVariant`). */',
    '  id: string;',
    '  label: string;',
    '  imageUrl: string;',
    '}',
    '',
    'export interface SpCharacter {',
    '  /** Hand-assigned kebab-case slug of the launch name, frozen once committed — the stable key tracked rows use. */',
    '  id: string;',
    '  name: string;',
    '  rarity: 4 | 5;',
    '  /** Reactor Attribute display name (Ignis, Glacies, Fulmen, Gravitas, Radiatio, Alba, Ferrugo, …). */',
    '  attribute: string;',
    '  /** Identity display name (Hero, Guardian, Outlaw, Victim, Saviour, Witness, …) — the Motive match key. */',
    '  identity: string;',
    '  /** Combat Style text as the source spells it; null when unknown. Catalog-only. */',
    '  combatStyle: string | null;',
    '  imageUrl: string;',
    '  /** Alternative portraits from the seed; null for a character with one form. */',
    '  variants: SpCharacterVariant[] | null;',
    '}',
    '',
    'export const ALL_SP_CHARACTERS: SpCharacter[] = [',
  ];

  const formatVariants = (variants) =>
    variants === null
      ? ['    variants: null,']
      : [
          '    variants: [',
          ...variants.flatMap((v) => [
            '      {',
            `        id: '${v.id}',`,
            `        label: ${jsStr(v.label)},`,
            `        imageUrl: '${v.imageUrl}',`,
            '      },',
          ]),
          '    ],',
        ];

  // jsStr() keeps the output Prettier-stable (see its definition) — the
  // loadExistingEntries read on the next run depends on quoting matching
  // exactly what `npm run format` would produce.
  const formatEntry = (c) =>
    [
      '  {',
      `    id: '${c.id}',`,
      `    name: ${jsStr(c.name)},`,
      `    rarity: ${c.rarity},`,
      `    attribute: ${jsStr(c.attribute)},`,
      `    identity: ${jsStr(c.identity)},`,
      `    combatStyle: ${c.combatStyle === null ? 'null' : jsStr(c.combatStyle)},`,
      `    imageUrl: '${c.imageUrl}',`,
      ...formatVariants(c.variants),
      '  },',
    ].join('\n');

  for (const rarity of [5, 4]) {
    const group = characters.filter((c) => c.rarity === rarity);
    if (group.length > 0) {
      lines.push(`  // ${rarity}-Stars`);
      lines.push(...group.map(formatEntry));
    }
  }

  lines.push('];', '');
  return lines.join('\n');
}

export function generateMotivesTs(motives) {
  const lines = [
    ...banner(MOTIVE_SEED_LABEL),
    '',
    'export interface SpMotive {',
    '  /** Hand-assigned kebab-case slug, frozen once committed — the stable key tracked rows use. Two Motives may share a name, never an id. */',
    '  id: string;',
    '  name: string;',
    '  rarity: 3 | 4 | 5;',
    '  /** Identity display name — the same vocabulary as SpCharacter.identity (the equip join key). */',
    '  identity: string;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_SP_MOTIVES: SpMotive[] = [',
  ];

  const formatEntry = (m) =>
    [
      '  {',
      `    id: '${m.id}',`,
      `    name: ${jsStr(m.name)},`,
      `    rarity: ${m.rarity},`,
      `    identity: ${jsStr(m.identity)},`,
      `    imageUrl: '${m.imageUrl}',`,
      '  },',
    ].join('\n');

  for (const rarity of [5, 4, 3]) {
    const group = motives.filter((m) => m.rarity === rarity);
    if (group.length > 0) {
      lines.push(`  // ${rarity}-Stars`);
      lines.push(...group.map(formatEntry));
    }
  }

  lines.push('];', '');
  return lines.join('\n');
}

export function generateImplementSetsTs(sets) {
  const lines = [
    ...banner(IMPLEMENT_SET_SEED_LABEL),
    '',
    '/** The piece name of a set in each Implement slot (slot ids from implements.ts). */',
    'export interface SpImplementPieces {',
    '  head: string;',
    '  neck: string;',
    '  secondary: string;',
    '  accessory: string;',
    '}',
    '',
    'export interface SpImplementSet {',
    '  /** Hand-assigned kebab-case slug, frozen once committed — the stable key tracked slots and preferences use. */',
    '  id: string;',
    '  name: string;',
    '  /** Short label for the card digest line. */',
    '  shortName: string;',
    '  pieces: SpImplementPieces;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_SP_IMPLEMENT_SETS: SpImplementSet[] = [',
  ];

  // The entry opens with `id` then `name`, which parseCatalogEntries reads back;
  // the nested `pieces` object is indented deeper, so it is not counted.
  const formatEntry = (s) =>
    [
      '  {',
      `    id: '${s.id}',`,
      `    name: ${jsStr(s.name)},`,
      `    shortName: ${jsStr(s.shortName)},`,
      '    pieces: {',
      `      head: ${jsStr(s.pieces.head)},`,
      `      neck: ${jsStr(s.pieces.neck)},`,
      `      secondary: ${jsStr(s.pieces.secondary)},`,
      `      accessory: ${jsStr(s.pieces.accessory)},`,
      '    },',
      `    imageUrl: '${s.imageUrl}',`,
      '  },',
    ].join('\n');

  lines.push(...sets.map(formatEntry));
  lines.push('];', '');
  return lines.join('\n');
}
