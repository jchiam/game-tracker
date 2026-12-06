// Unit tests for the shared CZN seed rules.
import { describe, it, expect } from 'vitest';
import {
  assertMintedSeedIds,
  buildHolds,
  buildIdPins,
  missingIds,
  parseCommittedFactions,
  validateArtOverrides,
} from './czn-seeds.mjs';
import { slugify } from './pipeline.mjs';

describe('assertMintedSeedIds', () => {
  const mint = (name) => slugify(name, '-');
  const label = 'scripts/seeds/czn-partners.json';

  it('returns the seed when every id is the kebab-case slug of its name', () => {
    const seed = [
      { id: 'sig', name: 'Sig' },
      { id: 'mei-lin', name: 'Mei Lin' },
    ];
    expect(assertMintedSeedIds(seed, { label, mint })).toBe(seed);
  });

  it('throws naming the entry and the expected slug on a mismatch', () => {
    const seed = [
      { id: 'sig', name: 'Sig' },
      { id: 'emily', name: 'Emilie' },
    ];
    expect(() => assertMintedSeedIds(seed, { label, mint })).toThrow(
      `${label} entry emily: id must be the kebab-case slug of its name ("emilie")`,
    );
  });

  it('applies to any minted-id seed, not only partners', () => {
    const seed = [{ id: 'sanguine-thorn', name: 'Sanguine Thorn' }];
    expect(assertMintedSeedIds(seed, { label: 'scripts/seeds/czn-fragment-sets.json', mint })).toBe(
      seed,
    );
  });
});

describe('validateArtOverrides', () => {
  const label = 'scripts/seeds/czn-art-overrides.json';
  const portrait = { width: 804, height: 924 };
  const run = (combatants) => validateArtOverrides({ combatants }, { label, portrait });

  it('returns an empty map for an empty seed', () => {
    expect(run([]).size).toBe(0);
  });

  it('maps each id to its face box, dropping the note', () => {
    const overrides = run([
      { id: 'haru', face: { left: 310, top: 150, side: 190 }, note: 'hand-set' },
    ]);
    expect(overrides.get('haru')).toEqual({ face: { left: 310, top: 150, side: 190 } });
  });

  it('throws when the seed is not { combatants: [] }', () => {
    expect(() => validateArtOverrides([], { label, portrait })).toThrow(
      `${label}: expected { "combatants": [] }`,
    );
  });

  it('throws on an entry without an id', () => {
    expect(() => run([{ face: { left: 0, top: 0, side: 10 } }])).toThrow(
      'combatants[0]: id must be a non-empty string',
    );
  });

  it('throws on a duplicate id', () => {
    expect(() =>
      run([
        { id: 'haru', face: { left: 0, top: 0, side: 10 } },
        { id: 'haru', face: { left: 1, top: 1, side: 10 } },
      ]),
    ).toThrow('combatants[1]: duplicate id "haru"');
  });

  it('throws on an entry without a face box', () => {
    expect(() => run([{ id: 'haru', note: 'todo' }])).toThrow(
      'combatants[0] (haru): face must be { left, top, side } in whole pixels',
    );
  });

  it('throws on a malformed face box', () => {
    expect(() => run([{ id: 'haru', face: { left: 10, top: 10 } }])).toThrow(
      'face must be { left, top, side } in whole pixels',
    );
    expect(() => run([{ id: 'haru', face: { left: -1, top: 0, side: 10 } }])).toThrow(
      'face must be',
    );
    expect(() => run([{ id: 'haru', face: { left: 0, top: 0, side: 0 } }])).toThrow('face must be');
  });

  it('throws on a face box outside the portrait', () => {
    expect(() => run([{ id: 'haru', face: { left: 700, top: 0, side: 200 } }])).toThrow(
      'face box falls outside the 804×924 portrait',
    );
    expect(() => run([{ id: 'haru', face: { left: 0, top: 800, side: 200 } }])).toThrow(
      'falls outside',
    );
  });
});

describe('buildIdPins', () => {
  const label = 'scripts/seeds/czn-id-pins.json partners';

  it('maps each charId to its committed id', () => {
    const pinned = buildIdPins(
      [
        { charId: '20033', id: 'lilian', name: 'Lillian', note: 'respelled' },
        { charId: '30044', id: 'westmaccot' },
      ],
      { label },
    );
    expect([...pinned]).toEqual([
      ['20033', 'lilian'],
      ['30044', 'westmaccot'],
    ]);
  });

  it('throws on a non-array, a non-digit charId, or a non-kebab id', () => {
    expect(() => buildIdPins({}, { label })).toThrow(`${label}: must be a JSON array`);
    expect(() => buildIdPins([{ charId: 20033, id: 'lilian' }], { label })).toThrow(
      'pin without a string-of-digits charId',
    );
    expect(() => buildIdPins([{ charId: '20033', id: 'Lilian' }], { label })).toThrow(
      'pin 20033: id must be kebab-case',
    );
  });

  it('throws on a duplicate charId or id', () => {
    expect(() =>
      buildIdPins(
        [
          { charId: '1', id: 'a' },
          { charId: '1', id: 'b' },
        ],
        { label },
      ),
    ).toThrow('duplicate charId or id');
    expect(() =>
      buildIdPins(
        [
          { charId: '1', id: 'a' },
          { charId: '2', id: 'a' },
        ],
        { label },
      ),
    ).toThrow('duplicate charId or id');
  });
});

describe('buildHolds', () => {
  const label = 'scripts/seeds/czn-partner-holds.json';

  it('maps each charId to its trimmed name', () => {
    const held = buildHolds([{ charId: '20023', name: ' Blanche ', note: 'unreleased' }], {
      label,
    });
    expect([...held]).toEqual([['20023', 'Blanche']]);
  });

  it('throws on a malformed or duplicate entry', () => {
    expect(() => buildHolds({}, { label })).toThrow(`${label}: must be a JSON array`);
    expect(() => buildHolds([{ charId: 20023, name: 'Blanche' }], { label })).toThrow(
      `${label}[0]: charId must be a string of digits`,
    );
    expect(() => buildHolds([{ charId: '20023', name: ' ' }], { label })).toThrow(
      `${label}[0] (20023): name must be a non-empty string`,
    );
    expect(() =>
      buildHolds(
        [
          { charId: '1', name: 'A' },
          { charId: '1', name: 'B' },
        ],
        { label },
      ),
    ).toThrow(`${label}[1]: duplicate charId 1`);
  });
});

describe('missingIds', () => {
  it('lists committed ids the regenerated catalog lacks', () => {
    expect(missingIds([{ id: 'a' }, { id: 'b' }, { id: 'c' }], [{ id: 'b' }, { id: 'd' }])).toEqual(
      ['a', 'c'],
    );
  });

  it('is empty when every committed id survives', () => {
    expect(missingIds([{ id: 'a' }], [{ id: 'a' }, { id: 'b' }])).toEqual([]);
  });
});

describe('parseCommittedFactions', () => {
  const source = `export const ALL_CZN_COMBATANTS: CznCombatant[] = [
  {
    id: 'mei-lin',
    name: 'Mei Lin',
    rarity: 5,
    class: 'Striker',
    element: 'Passion',
    faction: 'Ironrain',
    imageUrl: '/assets/chaos-zero-nightmare/combatants/mei-lin.webp',
  },
  {
    id: 'dahlia',
    name: 'Dahlia',
    rarity: 5,
    class: 'Hunter',
    element: 'Justice',
    faction: null,
    imageUrl: '/assets/chaos-zero-nightmare/combatants/dahlia.webp',
  },
  {
    id: 'renoa',
    name: 'Renoa',
    rarity: 4,
    class: 'Ranger',
    element: 'Void',
    faction: "The Holy Crusaders' Order",
    imageUrl: '/assets/chaos-zero-nightmare/combatants/renoa.webp',
  },
  {
    id: 'orlea',
    name: 'Orlea',
    rarity: 4,
    class: 'Psionic',
    element: 'Order',
    faction: 'Owl\\'s Watch',
    imageUrl: '/assets/chaos-zero-nightmare/combatants/orlea.webp',
  },
];`;

  it('maps each committed id to its faction, null kept as null', () => {
    const factions = parseCommittedFactions(source);
    expect(factions.get('mei-lin')).toBe('Ironrain');
    expect(factions.get('dahlia')).toBeNull();
    expect(factions.size).toBe(4);
  });

  it('reads double-quoted and escaped single-quoted factions verbatim', () => {
    const factions = parseCommittedFactions(source);
    expect(factions.get('renoa')).toBe("The Holy Crusaders' Order");
    expect(factions.get('orlea')).toBe("Owl's Watch");
  });

  it('returns an empty map for a source without entries', () => {
    expect(parseCommittedFactions('export const ALL_CZN_COMBATANTS = [];').size).toBe(0);
  });

  it('reads every faction in the committed catalog', async () => {
    const { readFile } = await import('node:fs/promises');
    const { resolve } = await import('node:path');
    const content = await readFile(
      resolve(process.cwd(), 'src/data/chaos-zero-nightmare/combatants.ts'),
      'utf-8',
    );
    const ids = [...content.matchAll(/^\s+id: '([^']+)'/gm)].map((m) => m[1]);
    const factions = parseCommittedFactions(content);
    expect([...factions.keys()]).toEqual(ids);
  });
});
