import { describe, it, expect } from 'vitest';
import { defineGear, makeStatMatcher, type GearConfig, type SetPlace } from './index';

type Slot = 'fixed' | 'a' | 'b' | 'c' | 'd' | 'e';
const SLOTS: Slot[] = ['fixed', 'a', 'b', 'c', 'd', 'e'];

interface Piece {
  set?: string;
  main?: string;
  subs?: string[];
}
interface Entity {
  pieces?: Partial<Record<Slot, Piece>>;
  places?: SetPlace<Slot>[];
  mains?: Partial<Record<Slot, string[]>>;
  subs?: string[];
  slots?: Slot[];
}

const chain = (stats: string[] = []) => stats.map((stat) => ({ stat }));

const config: GearConfig<Entity, Slot> = {
  matcher: makeStatMatcher({
    HP: { base: 'hp', isPercent: false },
    'HP%': { base: 'hp', isPercent: true },
    ATK: { base: 'atk', isPercent: false },
    'ATK%': { base: 'atk', isPercent: true },
    Rate: { base: 'crit-rate', isPercent: false },
    Dmg: { base: 'crit-mult', isPercent: false },
  }),
  subPool: ['HP', 'HP%', 'ATK', 'ATK%', 'Rate', 'Dmg', 'SPD', 'Break'],
  hasTarget: (e) => Boolean(e.places?.length || e.subs?.length || e.mains),
  slots: (e) =>
    (e.slots ?? SLOTS).map((id) => {
      const piece = e.pieces?.[id];
      const main = id === 'fixed' ? 'HP' : piece?.main;
      return {
        id,
        piece: piece
          ? { setId: piece.set ?? null, mains: main ? [main] : [], subStats: piece.subs ?? [] }
          : null,
        mainChain: id === 'fixed' ? null : chain(e.mains?.[id]),
        fixedMains: id === 'fixed' ? ['HP'] : undefined,
      };
    }),
  subChain: (e) => chain(e.subs),
  setTerm: () => 0,
  setPlaces: (e) => e.places ?? [],
};

const { ratePieces } = defineGear(config);
const rate = (entity: Entity) => {
  const ratings = ratePieces(entity)!;
  return Object.fromEntries(ratings.map((r) => [r.slot, r])) as Record<
    Slot,
    (typeof ratings)[number]
  >;
};
const place = (setId: string, count: number, slots?: Slot[]): SetPlace<Slot> => ({
  setId,
  count,
  value: 1 / 6,
  slots,
});
const SUBS = ['Rate', 'Dmg', 'SPD', 'ATK%'];
const fill = (piece: Piece): Partial<Record<Slot, Piece>> =>
  Object.fromEntries(SLOTS.map((slot) => [slot, piece]));

describe('piece grade', () => {
  it('is S when set, main, and substats all match', () => {
    const { a } = rate({
      slots: ['a'],
      places: [place('X', 1)],
      mains: { a: ['HP%'] },
      subs: SUBS,
      pieces: { a: { set: 'X', main: 'HP%', subs: SUBS } },
    });
    expect(a.grade).toBe('S');
    expect(a.gap).toBe(0);
    expect([a.set!.state, a.main!.state, a.sub!.state]).toEqual(['right', 'right', 'right']);
  });

  it('is C when only the main matches', () => {
    const { a } = rate({
      slots: ['a'],
      places: [place('X', 1)],
      mains: { a: ['HP%'] },
      subs: SUBS,
      pieces: { a: { set: 'Y', main: 'HP%', subs: ['Break'] } },
    });
    expect(a.grade).toBe('C');
  });

  it('does not count a fixed main, so a useless piece is D', () => {
    const { fixed } = rate({
      slots: ['fixed'],
      places: [place('X', 1)],
      subs: SUBS,
      pieces: { fixed: { set: 'Y', subs: ['Break'] } },
    });
    expect(fixed.grade).toBe('D');
    expect(fixed.main).toBeUndefined();
  });

  it('does not count a main without a target', () => {
    const { a } = rate({
      slots: ['a'],
      places: [place('X', 1)],
      subs: SUBS,
      pieces: { a: { set: 'X', main: 'HP', subs: SUBS } },
    });
    expect(a.grade).toBe('S');
    expect(a.main).toBeUndefined();
  });

  it('is empty when nothing can be judged', () => {
    const { fixed } = rate({ mains: { a: ['HP%'] }, pieces: { fixed: { set: 'Y' } } });
    expect(fixed.grade).toBe('');
    expect([fixed.set, fixed.main, fixed.sub]).toEqual([undefined, undefined, undefined]);
  });

  it('rates nothing without a target', () => {
    expect(ratePieces({ pieces: fill({ set: 'X' }) })).toBeNull();
  });
});

describe('set places', () => {
  it('asks the weakest surplus piece to become the set that is short', () => {
    const r = rate({
      places: [place('X', 4), place('Y', 2)],
      subs: SUBS,
      pieces: { ...fill({ set: 'X', subs: SUBS }), c: { set: 'X' }, e: { set: 'Y', subs: SUBS } },
    });
    expect(r.c.set).toEqual({ state: 'wrong', equipped: ['X'], wanted: ['Y'] });
    for (const slot of ['fixed', 'a', 'b', 'd', 'e'] as const) {
      expect(r[slot].set!.state).toBe('right');
    }
  });

  it('matches six pieces when both places want the same set', () => {
    const r = rate({ places: [place('X', 4), place('X', 2)], pieces: fill({ set: 'X' }) });
    expect(SLOTS.map((s) => r[s].set!.state)).toEqual(SLOTS.map(() => 'right'));
  });

  it('does not judge the set of slots left without a place', () => {
    const r = rate({
      places: [place('X', 4)],
      pieces: { ...fill({ set: 'X' }), d: { set: 'Z' }, e: { set: 'Q' } },
    });
    expect(r.d.set).toBeUndefined();
    expect(r.e.set).toBeUndefined();
  });

  it('gives open places to empty slots before weak pieces', () => {
    const pieces = fill({ set: 'Z', subs: ['Break'] });
    delete pieces.d;
    const r = rate({ places: [place('X', 1)], subs: SUBS, pieces });
    expect(r.d.set!.wanted).toEqual(['X']);
    expect(r.fixed.set).toBeUndefined();
  });

  it('names every fitting set that is short of pieces', () => {
    const r = rate({ places: [place('X', 2), place('Y', 2)], pieces: fill({ set: 'Z' }) });
    expect(r.fixed.set!.wanted).toEqual(['X', 'Y']);
  });

  it('never asks a slot for a set it cannot hold', () => {
    const r = rate({
      places: [place('X', 4, ['fixed', 'a', 'b', 'c']), place('P', 2, ['d', 'e'])],
      pieces: { ...fill({ set: 'X' }), d: { set: 'Q' }, e: { set: 'P' } },
    });
    expect(r.d.set!.wanted).toEqual(['P']);
  });
});

describe('main line', () => {
  it('names the wanted mains when wrong or partly right, and none when right', () => {
    const r = rate({
      mains: { a: ['HP%', 'SPD'], b: ['Rate'], c: ['SPD'], d: ['SPD'] },
      pieces: { a: { main: 'ATK%' }, b: { main: 'Dmg' }, c: { main: 'SPD' }, d: {} },
    });
    expect(r.a.main).toEqual({ state: 'wrong', equipped: ['ATK%'], wanted: ['HP%', 'SPD'] });
    expect(r.b.main).toEqual({ state: 'partly', equipped: ['Dmg'], wanted: ['Rate'] });
    expect(r.c.main).toEqual({ state: 'right', equipped: ['SPD'], wanted: [] });
    expect(r.d.main).toEqual({ state: 'wrong', equipped: [], wanted: ['SPD'] });
  });
});

describe('substat line', () => {
  const sub = (subs: string[], equipped: string[], main?: string) =>
    rate({ subs, pieces: { a: { main, subs: equipped } } }).a.sub;

  it('counts out of four and lists what is missing in target order', () => {
    expect(sub(SUBS, ['SPD', 'Break'])).toEqual({
      state: 'partly',
      met: 1,
      total: 4,
      missing: ['Rate', 'Dmg', 'ATK%'],
      alsoCounts: [],
    });
  });

  it('leaves out a wanted stat the main already uses', () => {
    expect(sub(SUBS, ['SPD'], 'Rate')).toMatchObject({
      met: 1,
      total: 3,
      missing: ['Dmg', 'ATK%'],
    });
  });

  describe('with a single wanted main the piece lacks', () => {
    const line = (subs: string[], equipped: string[], mains = ['Rate']) =>
      rate({ subs, mains: { a: mains }, pieces: { a: { main: 'HP%', subs: equipped } } }).a.sub;

    it('does not also ask for that stat as a substat', () => {
      expect(line(SUBS, ['SPD'])).toMatchObject({ met: 1, total: 3, missing: ['Dmg', 'ATK%'] });
    });

    it('still counts it when the piece has it as a substat', () => {
      expect(line(SUBS, ['Rate'])).toMatchObject({
        met: 1,
        total: 4,
        missing: ['Dmg', 'SPD', 'ATK%'],
      });
    });

    it('is right when nothing else is left to look for', () => {
      const subs = ['Rate', 'Dmg', 'SPD'];
      expect(line(subs, ['Dmg', 'SPD'])).toMatchObject({ state: 'right', met: 2, total: 2 });
    });

    it('has no line when that stat is the only wanted substat', () => {
      expect(line(['SPD'], [], ['SPD'])).toBeUndefined();
    });

    it('does the same for an empty slot', () => {
      const { a } = rate({ slots: ['a'], subs: SUBS, mains: { a: ['Rate'] } });
      expect(a.sub).toMatchObject({ met: 0, total: 3, missing: ['Dmg', 'SPD', 'ATK%'] });
    });

    it('keeps the stat when another main is also wanted', () => {
      expect(line(SUBS, [], ['Rate', 'Dmg'])!.missing).toEqual(SUBS);
    });

    it('keeps the stat when a main can repeat as a substat', () => {
      const [a] = defineGear({ ...config, mainCanRepeatAsSub: true }).ratePieces({
        slots: ['a'],
        subs: SUBS,
        mains: { a: ['Rate'] },
      })!;
      expect(a.sub!.missing).toEqual(SUBS);
    });
  });

  it('names partial-credit stats when nothing wanted is missing', () => {
    expect(sub(['ATK%'], ['ATK%'])).toEqual({
      state: 'partly',
      met: 1,
      total: 1,
      missing: [],
      alsoCounts: ['ATK'],
    });
  });

  it('lets a percent stat stand in for its flat form, once', () => {
    expect(sub(['ATK', 'SPD', 'Rate'], ['ATK%'])).toMatchObject({
      met: 1,
      missing: ['SPD', 'Rate'],
    });
    expect(sub(['ATK', 'ATK%', 'SPD'], ['ATK%'])).toMatchObject({
      met: 1,
      missing: ['ATK', 'SPD'],
    });
  });

  it('is right once four of a longer list are met', () => {
    expect(sub([...SUBS, 'Break'], SUBS)).toMatchObject({ state: 'right', met: 4, total: 4 });
  });
});

describe('farm order', () => {
  const target = {
    places: [place('X', 6)],
    mains: { a: ['HP%'], b: ['HP%'], c: ['HP%'], d: ['HP%'], e: ['HP%'] },
    subs: SUBS,
  };
  const perfect = fill({ set: 'X', main: 'HP%', subs: SUBS });
  const ranks = (pieces: Entity['pieces']) =>
    SLOTS.filter((s) => rate({ ...target, pieces })[s].farmRank !== null)
      .map((s) => [s, rate({ ...target, pieces })[s].farmRank])
      .sort((a, b) => Number(a[1]) - Number(b[1]));

  it('puts an empty slot before the worst filled ones, then slot order on ties', () => {
    const pieces = fill({ set: 'Z', main: 'HP%' });
    delete pieces.d;
    expect(ranks(pieces)).toEqual([
      ['d', 1],
      ['fixed', 2],
    ]);
  });

  it('marks only the slots that can still gain', () => {
    expect(ranks({ ...perfect, c: { set: 'X', main: 'HP%' } })).toEqual([['c', 1]]);
    expect(ranks(perfect)).toEqual([]);
  });

  it('is absent with a single slot', () => {
    const { a } = rate({ ...target, slots: ['a'], pieces: {} });
    expect(a.farmRank).toBeNull();
    expect(a.gap).toBeGreaterThan(0);
  });
});
