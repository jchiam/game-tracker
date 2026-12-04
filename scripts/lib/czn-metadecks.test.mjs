// Unit tests for the CZN Meta Decks list, taxonomy, and art helpers.
import { describe, it, expect } from 'vitest';
import {
  extractCatalogUrls,
  mapCombatants,
  mapPartners,
  mintedId,
  portraitUrl,
  faceIconUrl,
} from './czn-metadecks.mjs';

// Shape of the characters page: Next.js flight data naming hashed CDN catalogs.
const CDN = 'https://cdn.czndecksmeta.com/catalog/v2';
const PAGE = `<html><body><script>self.__next_f.push([1,"\\"catalog\\":{\\"cards\\":\\"${CDN}/en/cards.9e39879ac2a5.json\\",\\"combatants\\":\\"${CDN}/en/combatants.214d9472ec99.json\\",\\"partners\\":\\"${CDN}/en/partners.32f31d915371.json\\"}"])</script></body></html>`;

// Trimmed to the fields the mapper reads, in the catalog's spelling.
const unit = (over) => ({
  charId: '1062',
  name: 'Haru',
  className: 'striker',
  egoType: 'EGO_LOVE',
  rarity: 'SSR',
  released: true,
  ...over,
});
const partner = (over) => ({
  charId: '20001',
  name: 'Arwen',
  className: 'controller',
  factionId: 'terrascion',
  rarity: 'RARITY_SR',
  ...over,
});

describe('extractCatalogUrls', () => {
  it('returns the hashed combatants and partners catalog URLs from the page', () => {
    expect(extractCatalogUrls(PAGE)).toEqual({
      combatants: `${CDN}/en/combatants.214d9472ec99.json`,
      partners: `${CDN}/en/partners.32f31d915371.json`,
    });
  });

  it('prefers the English catalog when several locales are named', () => {
    const page = `${CDN}/ja/combatants.aaaaaaaaaaaa.json ${CDN}/en/combatants.bbbbbbbbbbbb.json ${CDN}/en/partners.cccccccccccc.json`;
    expect(extractCatalogUrls(page).combatants).toBe(`${CDN}/en/combatants.bbbbbbbbbbbb.json`);
  });

  it('throws naming the page and the catalog when one is absent', () => {
    expect(() =>
      extractCatalogUrls(`${CDN}/en/combatants.214d9472ec99.json`, { label: 'chars page' }),
    ).toThrow('chars page: no partners catalog URL found (page shape changed)');
  });
});

describe('mapCombatants', () => {
  it('maps a released unit to the catalog shape in display spelling', () => {
    const { combatants } = mapCombatants([
      unit({ charId: 30138, name: ' Dahlia ', className: 'hunter', egoType: 'EGO_NARCISSISM' }),
    ]);
    expect(combatants).toEqual([
      {
        id: 'dahlia',
        charId: '30138',
        name: 'Dahlia',
        rarity: 5,
        class: 'Hunter',
        element: 'Justice',
      },
    ]);
  });

  it('maps every known class and attribute', () => {
    const classes = ['striker', 'knight', 'ranger', 'hunter', 'psionic', 'controller'];
    const elements = ['EGO_LOVE', 'EGO_NORMS', 'EGO_NARCISSISM', 'EGO_CREED', 'EGO_INSTINCT'];
    const { combatants, unknownVocabulary } = mapCombatants(
      classes.map((className, i) =>
        unit({ charId: `${i}`, name: `U${i}`, className, egoType: elements[i % 5] }),
      ),
    );
    expect(combatants.map((c) => c.class)).toEqual([
      'Striker',
      'Vanguard',
      'Ranger',
      'Hunter',
      'Psionic',
      'Controller',
    ]);
    expect(new Set(combatants.map((c) => c.element))).toEqual(
      new Set(['Passion', 'Order', 'Justice', 'Void', 'Instinct']),
    );
    expect(unknownVocabulary).toEqual([]);
  });

  it('keeps only released units and counts the rest', () => {
    const result = mapCombatants([
      unit(),
      unit({ charId: '30004', name: '30004', released: false }),
      unit({ charId: '99999', name: 'Battle Test 3', className: 'none', released: false }),
    ]);
    expect(result.combatants.map((c) => c.id)).toEqual(['haru']);
    expect(result.excludedCount).toBe(2);
  });

  it('maps SR to 4 stars', () => {
    expect(mapCombatants([unit({ rarity: 'SR' })]).combatants[0].rarity).toBe(4);
  });

  it('emits an unknown class or attribute title-cased and reports it', () => {
    const { combatants, unknownVocabulary } = mapCombatants([
      unit({ className: 'new_class', egoType: 'EGO_DOUBT' }),
    ]);
    expect(combatants[0]).toMatchObject({ class: 'New Class', element: 'Ego Doubt' });
    expect(unknownVocabulary).toEqual(['Haru: class "new_class"', 'Haru: attribute "EGO_DOUBT"']);
  });

  it('pins a charId to its committed id and reports unused pins', () => {
    const pinned = new Map([
      ['1062', 'haru-old'],
      ['555', 'gone'],
    ]);
    const result = mapCombatants([unit()], { pinned });
    expect(result.combatants[0].id).toBe('haru-old');
    expect(result.unusedPins).toEqual(['555']);
  });

  it('throws naming the unit on an unexpected rarity, class, or attribute', () => {
    expect(() => mapCombatants([unit({ rarity: 'UR' })], { label: 'cat' })).toThrow(
      'cat Haru: unexpected rarity "UR"',
    );
    expect(() => mapCombatants([unit({ className: '' })])).toThrow('Haru: className missing');
    expect(() => mapCombatants([unit({ egoType: undefined })])).toThrow('Haru: egoType missing');
  });

  it('throws on a duplicate id', () => {
    expect(() => mapCombatants([unit(), unit({ charId: '2' })])).toThrow(
      "Duplicate catalog id 'haru'",
    );
  });

  it('throws when the payload is empty, not an array, or lists no released unit', () => {
    expect(() => mapCombatants([], { label: 'cat' })).toThrow('cat: expected a non-empty array');
    expect(() => mapCombatants({ units: [] })).toThrow('expected a non-empty array');
    expect(() => mapCombatants([unit({ released: false })], { label: 'cat' })).toThrow(
      'cat: no released units',
    );
  });

  it('throws on a unit without a numeric charId', () => {
    expect(() => mapCombatants([unit({ charId: 'x1' })])).toThrow(
      'unit without a name or numeric charId',
    );
  });
});

describe('mapPartners', () => {
  it('maps every unit to the catalog shape with its faction', () => {
    const { partners, withheld } = mapPartners([
      partner(),
      partner({
        charId: '30139',
        name: 'Edelyn',
        className: 'hunter',
        factionId: 'zera',
        rarity: 'RARITY_SSR',
      }),
      partner({
        charId: '20005',
        name: 'Akad',
        className: 'knight',
        factionId: '',
        rarity: 'RARITY_R',
      }),
    ]);
    expect(partners).toEqual([
      {
        id: 'arwen',
        charId: '20001',
        name: 'Arwen',
        rarity: 4,
        class: 'Controller',
        faction: 'Terrascion',
      },
      {
        id: 'edelyn',
        charId: '30139',
        name: 'Edelyn',
        rarity: 5,
        class: 'Hunter',
        faction: 'Zera',
      },
      { id: 'akad', charId: '20005', name: 'Akad', rarity: 3, class: 'Vanguard', faction: null },
    ]);
    expect(withheld).toEqual([]);
  });

  it('maps faction ids to the display spelling', () => {
    const ids = ['vagabond', 'silayma', 'iron_rain', 'holy_warcross', 'stella_familia', 'peltion'];
    const { partners, unknownVocabulary } = mapPartners(
      ids.map((factionId, i) => partner({ charId: `${i}`, name: `P${i}`, factionId })),
    );
    expect(partners.map((p) => p.faction)).toEqual([
      'Wanderer',
      'Sileyma',
      'Ironrain',
      'The Holy Crusaders',
      'Stella Familia',
      'Peltion',
    ]);
    expect(unknownVocabulary).toEqual([]);
  });

  it('withholds held units and reports holds that match nothing', () => {
    const held = new Map([
      ['20023', 'Blanche'],
      ['777', 'Ghost'],
    ]);
    const result = mapPartners([partner(), partner({ charId: '20023', name: 'Blanche' })], {
      held,
    });
    expect(result.partners.map((p) => p.id)).toEqual(['arwen']);
    expect(result.withheld).toEqual(['Blanche']);
    expect(result.unusedHolds).toEqual(['777']);
  });

  it('keeps a pinned respelling on its committed id', () => {
    const { partners } = mapPartners([partner({ charId: '20033', name: 'Lillian' })], {
      pinned: new Map([['20033', 'lilian']]),
    });
    expect(partners[0]).toMatchObject({ id: 'lilian', name: 'Lillian' });
  });

  it('reports an unknown faction and emits it title-cased', () => {
    const { partners, unknownVocabulary } = mapPartners([partner({ factionId: 'dark_star' })]);
    expect(partners[0].faction).toBe('Dark Star');
    expect(unknownVocabulary).toEqual(['Arwen: faction "dark_star"']);
  });

  it('throws on a rarity outside 3–5', () => {
    expect(() => mapPartners([partner({ rarity: 'SSR' })])).toThrow('unexpected rarity "SSR"');
  });
});

describe('ids and urls', () => {
  it('mints kebab-case name slugs', () => {
    expect(mintedId('Mei Lin')).toBe('mei-lin');
    expect(mintedId("Conquerer's Aspect")).toBe('conquerer-s-aspect');
  });

  it('builds the CDN portrait and face icon URLs from a charId', () => {
    expect(portraitUrl('1062')).toBe(
      'https://cdn.czndecksmeta.com/face/character/portrait_character_1062.webp',
    );
    expect(faceIconUrl('1062')).toBe(
      'https://cdn.czndecksmeta.com/face/character/face_character_1062.webp',
    );
  });
});
