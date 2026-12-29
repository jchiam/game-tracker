import { describe, it, expect } from 'vitest';
import type {
  CznTrackedCombatant,
  HsrTrackedCharacter,
  N2ETrackedCharacter,
  P5xTrackedThief,
  ZzzTrackedAgent,
} from '@/types';
import { ALL_CZN_FRAGMENT_SETS } from '@/data/chaos-zero-nightmare/fragment_sets';
import type { PieceRating } from './scoring';
import { calculateCartridgeScore, rateCartridge } from './cartridgeScoring';
import { calculateDiscScore, rateDiscs } from './discScoring';
import { calculateFragmentScore, rateFragments } from './fragmentScoring';
import { calculateRelicScore, rateRelics } from './relicScoring';
import { calculateRevelationScore, rateRevelations } from './revelationScoring';

const chain = (...stats: string[]) =>
  stats.map((stat, orderIndex) => ({ stat, operator: null, orderIndex }));

const hsr = (
  relics: Partial<HsrTrackedCharacter['relics']>,
  prefs: Partial<HsrTrackedCharacter['buildPreferences']> = {},
) =>
  ({
    relics: {
      head: null,
      hands: null,
      body: null,
      feet: null,
      sphere: null,
      rope: null,
      ...relics,
    },
    buildPreferences: {
      relicSetId: '101',
      planarSetId: '301',
      mainStats: {
        body: chain('CRIT Rate'),
        feet: chain('SPD'),
        sphere: chain('ATK%'),
        rope: chain('ATK%'),
      },
      subStats: chain('CRIT Rate', 'CRIT DMG', 'ATK%'),
      ...prefs,
    },
  }) as HsrTrackedCharacter;

const p5x = (
  revelations: Partial<P5xTrackedThief['revelations']>,
  prefs: Partial<P5xTrackedThief['revelationPreferences']> = {},
) =>
  ({
    revelations: { sun: null, moon: null, star: null, sky: null, space: null, ...revelations },
    revelationPreferences: {
      heavensSetId: 'peace',
      spaceSetId: 'trust',
      mainStats: {
        moon: chain('attack-pct'),
        star: chain('attack-pct'),
        sky: chain('attack-pct'),
      },
      subStats: chain('crit-rate', 'attack-pct', 'attack'),
      ...prefs,
    },
  }) as P5xTrackedThief;

type Discs = ZzzTrackedAgent['discs'];
const zzz = (discs: Partial<Discs>, prefs: Partial<ZzzTrackedAgent['buildPreferences']> = {}) =>
  ({
    discs: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, ...discs },
    buildPreferences: {
      discSuit4Id: 'A',
      discSuit2Id: 'B',
      mainStats: { 4: chain('CRIT Rate'), 5: chain('ATK%'), 6: chain('ATK%') },
      subStats: chain('CRIT Rate', 'CRIT DMG', 'ATK%'),
      ...prefs,
    },
  }) as ZzzTrackedAgent;
const disc = (suitId: string, mainStat: string, ...subStats: string[]) => ({
  suitId,
  mainStat,
  subStats,
});

const twoPiece = ALL_CZN_FRAGMENT_SETS.filter((s) => s.pieces === 2).map((s) => s.id);
const fourPiece = ALL_CZN_FRAGMENT_SETS.filter((s) => s.pieces === 4).map((s) => s.id);
const czn = (
  fragments: Partial<CznTrackedCombatant['fragments']>,
  targetSetIds: string[] = [fourPiece[0], twoPiece[0]],
) =>
  ({
    fragments: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, ...fragments },
    fragmentPreferences: {
      targetSetIds,
      mainStats: { 4: chain('Critical Chance%'), 5: chain('ATK%'), 6: chain('ATK%') },
      subStats: chain('Critical Damage%', 'ATK%'),
    },
  }) as CznTrackedCombatant;
const fragment = (setId: string, mainStat: string, ...subStats: string[]) => ({
  setId,
  mainStat,
  subStats,
});

const n2e = (
  c: Partial<N2ETrackedCharacter>,
  prefs: Partial<N2ETrackedCharacter['cartridgePreferences']> = {},
) =>
  ({
    cartridgeId: null,
    cartridgeMainStat: null,
    cartridgeSubStats: [],
    cartridgePreferences: {
      cartridgeId: 'Cosmos_orange',
      mainStats: chain('CRIT Rate'),
      subStats: chain('ATK%', 'CRIT DMG'),
      ...prefs,
    },
    ...c,
  }) as N2ETrackedCharacter;

const fullHsr: HsrTrackedCharacter['relics'] = {
  head: { setId: '101', mainStat: 'HP', subStats: ['CRIT Rate'] },
  hands: { setId: '102', mainStat: 'ATK', subStats: ['CRIT Rate', 'CRIT DMG', 'ATK%'] },
  body: { setId: '101', mainStat: 'CRIT DMG', subStats: [] },
  feet: { setId: '101', mainStat: 'ATK%', subStats: ['HP'] },
  sphere: { setId: '301', mainStat: 'ATK%', subStats: ['CRIT Rate'] },
  rope: { setId: '302', mainStat: 'ATK%', subStats: ['ATK'] },
};

const sumGaps = (ratings: PieceRating<unknown>[] | null) =>
  ratings!.reduce((sum, r) => sum + r.gap, 0);

/** Points of the score that no slot can earn because that set target is missing. */
const cases: [
  name: string,
  score: number,
  ratings: PieceRating<unknown>[] | null,
  unset: number,
][] = [
  ['HSR full', calculateRelicScore(hsr(fullHsr)), rateRelics(hsr(fullHsr)), 0],
  [
    'HSR partial',
    calculateRelicScore(hsr({ body: fullHsr.body })),
    rateRelics(hsr({ body: fullHsr.body })),
    0,
  ],
  [
    'HSR without a planar target',
    calculateRelicScore(hsr(fullHsr, { planarSetId: null })),
    rateRelics(hsr(fullHsr, { planarSetId: null })),
    35 * 0.33,
  ],
  ...(
    [
      [
        'P5X',
        p5x({
          sun: { setId: 'peace', mainStat: 'hp', subStats: ['attack'] },
          moon: { setId: 'other', mainStat: 'attack', subStats: ['crit-mult'] },
          space: { setId: 'trust', mainStat: null, subStats: ['crit-rate'] },
        }),
        0,
      ],
      [
        'P5X without a Heavens target',
        p5x({ space: { setId: 'x', mainStat: null, subStats: [] } }, { heavensSetId: null }),
        35 * 0.75,
      ],
    ] as const
  ).map(([name, e, unset]): (typeof cases)[number] => [
    name,
    calculateRevelationScore(e),
    rateRevelations(e),
    unset,
  ]),
  ...(
    [
      [
        'ZZZ with a spare disc',
        zzz({
          1: disc('A', 'HP', 'CRIT Rate'),
          2: disc('A', 'ATK'),
          3: disc('A', 'DEF', 'ATK%'),
          4: disc('A', 'CRIT DMG', 'ATK'),
          5: disc('A', 'ATK%', 'CRIT Rate'),
          6: disc('B', 'ATK%'),
        }),
      ],
      [
        'ZZZ one suit twice, three discs',
        zzz({ 1: disc('A', 'HP'), 2: disc('A', 'ATK'), 3: disc('A', 'DEF') }, { discSuit2Id: 'A' }),
      ],
    ] as const
  ).map(([name, e]): (typeof cases)[number] => [name, calculateDiscScore(e), rateDiscs(e), 0]),
  ...(
    [
      [
        'CZN 4+2',
        czn({
          1: fragment(fourPiece[0], 'Flat ATK', 'ATK%'),
          4: fragment(twoPiece[1], 'Critical Damage%'),
        }),
      ],
      [
        'CZN 2+2+2',
        czn(
          {
            1: fragment(twoPiece[0], 'Flat ATK'),
            2: fragment(twoPiece[0], 'Flat DEF'),
            3: fragment(twoPiece[0], 'Flat HP'),
            4: fragment(twoPiece[1], 'Critical Chance%'),
          },
          twoPiece.slice(0, 3),
        ),
      ],
    ] as const
  ).map(([name, e]): (typeof cases)[number] => [
    name,
    calculateFragmentScore(e),
    rateFragments(e),
    0,
  ]),
  ...(
    [
      [
        'N2E lower rarity',
        n2e({
          cartridgeId: 'Cosmos_purple',
          cartridgeMainStat: 'CRIT DMG',
          cartridgeSubStats: ['ATK'],
        }),
        0,
      ],
      [
        'N2E without a cartridge target',
        n2e({ cartridgeId: 'Cosmos_blue', cartridgeMainStat: 'CRIT Rate' }, { cartridgeId: null }),
        35,
      ],
    ] as const
  ).map(([name, e, unset]): (typeof cases)[number] => [
    name,
    calculateCartridgeScore(e),
    rateCartridge(e),
    unset,
  ]),
];

describe('piece gaps', () => {
  it.each(cases)('%s: score, gaps, and unset targets add up to 100', (_, score, ratings, unset) => {
    expect(score).toBeGreaterThan(0);
    expect(score + sumGaps(ratings) + unset).toBeCloseTo(100, 4);
  });

  it.each([
    ['HSR', rateRelics(hsr({}))],
    ['P5X', rateRevelations(p5x({}))],
    ['ZZZ', rateDiscs(zzz({}))],
    ['CZN', rateFragments(czn({}))],
    ['N2E', rateCartridge(n2e({}))],
  ])('%s: an empty loadout loses all 100 points', (_, ratings) => {
    expect(ratings!.every((r) => r.isEmpty && r.grade === '')).toBe(true);
    expect(sumGaps(ratings)).toBeCloseTo(100, 4);
  });
});

describe('per-game targets', () => {
  it('HSR asks a wrong Sphere for the planar set only', () => {
    const relics = { ...fullHsr, sphere: { ...fullHsr.sphere!, setId: '302' } };
    expect(rateRelics(hsr(relics))![4].set!.wanted).toEqual(['301']);
  });

  it('P5X asks Space for the Space set and the others for the Heavens set', () => {
    const ratings = rateRevelations(p5x({}))!;
    expect(ratings.map((r) => [r.slot, r.set!.wanted])).toEqual([
      ['space', ['trust']],
      ['sun', ['peace']],
      ['moon', ['peace']],
      ['star', ['peace']],
      ['sky', ['peace']],
    ]);
  });

  it('P5X never asks Space for a stat that is its fixed main', () => {
    const [space] = rateRevelations(p5x({}))!;
    expect(space.sub!.missing).toEqual(['crit-rate', 'attack-pct']);
  });

  it('CZN asks a third piece of a 2-piece set to become a set that is short', () => {
    const e = czn(
      {
        1: fragment(twoPiece[0], 'Flat ATK', 'ATK%'),
        2: fragment(twoPiece[0], 'Flat DEF', 'ATK%'),
        3: fragment(twoPiece[0], 'Flat HP'),
        4: fragment(twoPiece[1], 'Critical Chance%'),
        5: fragment(twoPiece[1], 'ATK%'),
        6: fragment(twoPiece[2], 'ATK%'),
      },
      twoPiece.slice(0, 3),
    );
    expect(rateFragments(e)!.map((r) => r.set!.state)).toEqual([
      'right',
      'right',
      'wrong',
      'right',
      'right',
      'right',
    ]);
    expect(rateFragments(e)![2].set!.wanted).toEqual([twoPiece[2]]);
  });

  it('N2E marks the target cartridge at a lower rarity as partly right', () => {
    const [rating] = rateCartridge(n2e({ cartridgeId: 'Cosmos_purple' }))!;
    expect(rating.set).toEqual({
      state: 'partly',
      equipped: ['Cosmos_purple'],
      wanted: ['Cosmos_orange'],
    });
    expect(rating.farmRank).toBeNull();
  });
});
