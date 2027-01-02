import { describe, it, expect, afterEach, vi } from 'vitest';

// Lets a test pin the relic score; null keeps the real scorer.
const pinned = vi.hoisted(() => ({ score: null as number | null }));
vi.mock('@/utils/relicScoring', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/relicScoring')>();
  return {
    ...real,
    calculateRelicScore: (...args: Parameters<typeof real.calculateRelicScore>) =>
      pinned.score ?? real.calculateRelicScore(...args),
  };
});

import { calculateCompletion, displayCompletion, type CompletionPart } from '@/utils/completion';
import { ALL_WEAPONS } from '@/data/arknights-endfield/weapons';
import { ALL_CZN_FRAGMENT_SETS } from '@/data/chaos-zero-nightmare/fragment_sets';
import { AE_COMPLETION_PARTS } from '@/pages/arknights-endfield/completionWeights';
import { CZN_COMPLETION_PARTS } from '@/pages/chaos-zero-nightmare/completionWeights';
import { HSR_COMPLETION_PARTS } from '@/pages/honkai-star-rail/completionWeights';
import { N2E_COMPLETION_PARTS } from '@/pages/neverness-to-everness/completionWeights';
import { P5X_COMPLETION_PARTS } from '@/pages/persona-5-phantom-x/completionWeights';
import { R1999_COMPLETION_PARTS } from '@/pages/reverse1999/completionWeights';
import { SP_COMPLETION_PARTS } from '@/pages/silver-palace/completionWeights';
import { ZZZ_COMPLETION_PARTS } from '@/pages/zenless-zone-zero/completionWeights';
import type {
  AeTrackedOperator,
  CznTrackedCombatant,
  HsrTrackedCharacter,
  N2ETrackedCharacter,
  P5xTrackedThief,
  R1999TrackedArcanist,
  SpTrackedCharacter,
  ZzzTrackedAgent,
} from '@/types';

/**
 * Completion contract (`shared-completion-percent`) over every roster-modality
 * game, plus each game's worked results from the spec. A fixture holds only
 * the fields completion may read; `dupes` raises every duplicate rank that
 * cannot be maxed without pulling for copies.
 */
interface GameCase<E> {
  parts: CompletionPart<E>[];
  /** A newly added entity: every field at its starting value. */
  fresh: E;
  /** Every part at its target, at the lowest duplicate ranks. */
  built: E;
  /** `built` with no Target Build set. */
  untargeted: Partial<E>;
  /** Highest completion with no target (the proposal's table). */
  untargetedMax: number;
  /** Those duplicate ranks at their maximum. */
  dupes: Partial<E>;
  /** Items removed with their stored levels kept, and the weight they lose. */
  unequipped?: Partial<E>;
  unequippedLoss?: number;
}

const game = <E>(
  parts: CompletionPart<E>[],
  fresh: Partial<E>,
  built: Partial<E>,
  rest: Omit<GameCase<E>, 'parts' | 'fresh' | 'built'>,
): GameCase<E> => ({
  parts,
  fresh: fresh as E,
  built: { ...fresh, ...built } as E,
  ...rest,
});

const piece = (setId: string) => ({ setId, mainStat: 'x', subStats: [] });
const disc = (suitId: string) => ({ suitId, mainStat: 'x', subStats: [] });

const HSR = game<HsrTrackedCharacter>(
  HSR_COMPLETION_PARTS,
  {
    level: 1,
    tracesAttained: false,
    lightConeId: null,
    lightConeLevel: 1,
    eidolon: 0,
    lightConeSuperimposition: 1,
    lightConePreferences: [],
    relics: { head: null, hands: null, body: null, feet: null, sphere: null, rope: null },
    buildPreferences: { mainStats: { body: [], feet: [], sphere: [], rope: [] }, subStats: [] },
  },
  {
    level: 80,
    tracesAttained: true,
    lightConeId: 'cone',
    lightConeLevel: 80,
    lightConePreferences: ['cone'],
    relics: {
      head: piece('101'),
      hands: piece('101'),
      body: piece('101'),
      feet: piece('101'),
      sphere: piece('301'),
      rope: piece('301'),
    },
    buildPreferences: {
      mainStats: { body: [], feet: [], sphere: [], rope: [] },
      subStats: [],
      relicSetId: '101',
      planarSetId: '301',
    },
  },
  {
    untargeted: {
      lightConePreferences: [],
      buildPreferences: { mainStats: { body: [], feet: [], sphere: [], rope: [] }, subStats: [] },
    },
    untargetedMax: 50,
    dupes: { eidolon: 6, lightConeSuperimposition: 5 },
    unequipped: { lightConeId: null },
    unequippedLoss: 22.5,
  },
);

const ZZZ = game<ZzzTrackedAgent>(
  ZZZ_COMPLETION_PARTS,
  {
    level: 1,
    mindscape: 0,
    coreSkill: 0,
    skillProgress: 0,
    discs: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
    buildPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [] },
    wEngineId: null,
    wEngineLevel: 0,
    wEnginePhase: 1,
    wEnginePreferences: [],
  },
  {
    level: 60,
    coreSkill: 6,
    skillProgress: 2,
    discs: {
      1: disc('4pc'),
      2: disc('4pc'),
      3: disc('4pc'),
      4: disc('4pc'),
      5: disc('2pc'),
      6: disc('2pc'),
    },
    buildPreferences: {
      mainStats: { 4: [], 5: [], 6: [] },
      subStats: [],
      discSuit4Id: '4pc',
      discSuit2Id: '2pc',
    },
    wEngineId: 'engine',
    wEngineLevel: 60,
    wEnginePreferences: ['engine'],
  },
  {
    untargeted: {
      wEnginePreferences: [],
      buildPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [] },
    },
    untargetedMax: 65,
    dupes: { mindscape: 6, wEnginePhase: 5 },
    unequipped: { wEngineId: null },
    unequippedLoss: 15,
  },
);

const fourPiece = ALL_CZN_FRAGMENT_SETS.find((s) => s.pieces === 4)!.id;
const twoPiece = ALL_CZN_FRAGMENT_SETS.find((s) => s.pieces === 2)!.id;

const CZN = game<CznTrackedCombatant>(
  CZN_COMPLETION_PARTS,
  {
    level: 1,
    ego: 0,
    potentialAttained: false,
    partnerId: null,
    partnerLevel: 1,
    partnerEgo: 0,
    partnerPreferences: [],
    fragments: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
    fragmentPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [], targetSetIds: [] },
  },
  {
    level: 60,
    potentialAttained: true,
    partnerId: 'zeta',
    partnerLevel: 60,
    partnerPreferences: ['zeta'],
    fragments: {
      1: piece(fourPiece),
      2: piece(fourPiece),
      3: piece(fourPiece),
      4: piece(fourPiece),
      5: piece(twoPiece),
      6: piece(twoPiece),
    },
    fragmentPreferences: {
      mainStats: { 4: [], 5: [], 6: [] },
      subStats: [],
      targetSetIds: [fourPiece, twoPiece],
    },
  },
  {
    untargeted: {
      partnerPreferences: [],
      fragmentPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [], targetSetIds: [] },
    },
    untargetedMax: 50,
    dupes: { ego: 6, partnerEgo: 4 },
    unequipped: { partnerId: null },
    unequippedLoss: 25,
  },
);

const N2E = game<N2ETrackedCharacter>(
  N2E_COMPLETION_PARTS,
  {
    level: 1,
    modulesConfigured: false,
    abilitiesMaxed: false,
    awakening: [false, false, false, false, false, false],
    arcId: null,
    arcLevel: 1,
    arcTier: 1,
    arcPreferences: [],
    cartridgeId: null,
    cartridgeRarity: null,
    cartridgeLevel: 0,
    cartridgeMainStat: null,
    cartridgeSubStats: [],
    cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [] },
  },
  {
    level: 90,
    modulesConfigured: true,
    abilitiesMaxed: true,
    arcId: 'arc',
    arcPreferences: ['arc'],
    arcLevel: 80,
    cartridgeId: 'Cosmos_orange',
    cartridgeRarity: 'S',
    cartridgeLevel: 20,
    cartridgeMainStat: 'ATK%',
    cartridgePreferences: { cartridgeId: 'Cosmos_orange', mainStats: [], subStats: [] },
  },
  {
    untargeted: {
      arcPreferences: [],
      cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [] },
    },
    untargetedMax: 75,
    dupes: { awakening: [true, true, true, true, true, true], arcTier: 5 },
    // The main stat stays behind, as it can after a cartridge is cleared.
    unequipped: { arcId: null, cartridgeId: null },
    unequippedLoss: 45,
  },
);

const card = piece('power');
const P5X = game<P5xTrackedThief>(
  P5X_COMPLETION_PARTS,
  {
    hasMindscapeCore: true,
    level: 1,
    awareness: 0,
    skillProgress: 0,
    mindscapeProgress: 0,
    mindscapeCoreProgress: 0,
    weaponRarity: 2,
    weaponLevel: 1,
    weaponForge: 0,
    revelations: { sun: null, moon: null, star: null, sky: null, space: null },
    revelationPreferences: {
      heavensSetId: null,
      spaceSetId: null,
      mainStats: { moon: [], star: [], sky: [] },
      subStats: [],
      comments: '',
    },
  },
  {
    level: 100,
    skillProgress: 2,
    mindscapeProgress: 3,
    mindscapeCoreProgress: 5,
    weaponLevel: 80,
    revelations: { sun: card, moon: card, star: card, sky: card, space: piece('space') },
    revelationPreferences: {
      heavensSetId: 'power',
      spaceSetId: 'space',
      mainStats: { moon: [], star: [], sky: [] },
      subStats: [],
      comments: '',
    },
  },
  {
    untargeted: {
      revelationPreferences: {
        heavensSetId: null,
        spaceSetId: null,
        mainStats: { moon: [], star: [], sky: [] },
        subStats: [],
        comments: '',
      },
    },
    untargetedMax: 75,
    dupes: { awareness: 6, weaponRarity: 5, weaponForge: 6 },
  },
);

const R1999 = game<R1999TrackedArcanist>(
  R1999_COMPLETION_PARTS,
  {
    hasEuphoria: true,
    level: 1,
    portraitLevel: 0,
    resonanceLevel: 0,
    euphoriaStage: 0,
    psychubeName: null,
    psychubeLevel: 1,
    psychubeAmplification: 1,
    psychubePreferences: [],
  },
  {
    level: 60,
    resonanceLevel: 10,
    euphoriaStage: 4,
    psychubeName: 'Brave New World',
    psychubeLevel: 60,
    psychubeAmplification: 5,
    psychubePreferences: ['Brave New World'],
  },
  {
    untargeted: { psychubePreferences: [] },
    untargetedMax: 90,
    dupes: { portraitLevel: 5 },
    unequipped: { psychubeName: null },
    unequippedLoss: 25,
  },
);

const [weapon, otherWeapon] = ALL_WEAPONS;
const AE = game<AeTrackedOperator>(
  AE_COMPLETION_PARTS,
  {
    level: 1,
    phase: 0,
    skillsMaxed: false,
    weaponName: null,
    weaponLevel: 1,
    weaponPreferences: [],
  },
  {
    level: 90,
    skillsMaxed: true,
    weaponName: weapon.name,
    weaponLevel: 90,
    weaponPreferences: [weapon.id],
  },
  {
    untargeted: { weaponPreferences: [] },
    untargetedMax: 90,
    dupes: { phase: 5 },
    unequipped: { weaponName: null },
    unequippedLoss: 35,
  },
);

const implementsOf = (...sets: (string | null)[]): Partial<SpTrackedCharacter> => ({
  implementHead: sets[0] ?? null,
  implementNeck: sets[1] ?? null,
  implementSecondary: sets[2] ?? null,
  implementAccessory: sets[3] ?? null,
});
const SP = game<SpTrackedCharacter>(
  SP_COMPLETION_PARTS,
  {
    level: 1,
    psyche: 0,
    methodProgress: 0,
    motiveId: null,
    motiveLevel: 1,
    motiveRank: 1,
    motivePreferences: [],
    implementSetPreferences: [],
    ...implementsOf(),
  },
  {
    level: 80,
    methodProgress: 2,
    motiveId: 'motive',
    motiveLevel: 80,
    implementSetPreferences: ['a', 'b', 'c', 'd'],
    ...implementsOf('a', 'a', 'a', 'a'),
  },
  {
    untargeted: { implementSetPreferences: [] },
    untargetedMax: 80,
    dupes: { psyche: 6, motiveRank: 5 },
    unequipped: { motiveId: null },
    unequippedLoss: 20,
  },
);

afterEach(() => {
  pinned.score = null;
});

const GAMES: Record<string, GameCase<any>> = {
  hsr: HSR,
  zzz: ZZZ,
  czn: CZN,
  n2e: N2E,
  p5x: P5X,
  r1999: R1999,
  ae: AE,
  sp: SP,
};

/** Completion of a game's `base` entity with some fields changed. */
const pct = <E>(g: GameCase<E>, over: Partial<E> = {}, base: E = g.built) =>
  calculateCompletion({ ...base, ...over }, g.parts).percent;

describe.each(Object.entries(GAMES))('%s completion', (_id, g) => {
  it('has uniquely named parts whose weights sum to 100', () => {
    expect(g.parts.reduce((sum, p) => sum + p.weight, 0)).toBe(100);
    expect(new Set(g.parts.map((p) => p.id)).size).toBe(g.parts.length);
  });

  it('labels every part, uniquely', () => {
    expect(g.parts.filter((p) => p.label.trim() === '')).toEqual([]);
    expect(new Set(g.parts.map((p) => p.label)).size).toBe(g.parts.length);
  });

  it('is 0 for a freshly added entity', () => {
    expect(pct(g, {}, g.fresh)).toBe(0);
  });

  it('is 100, and shows 100, for a fully built entity', () => {
    expect(pct(g)).toBeCloseTo(100);
    expect(displayCompletion(pct(g))).toBe(100);
  });

  it('stops at the no-target maximum when no target is set', () => {
    expect(pct(g, g.untargeted)).toBeCloseTo(g.untargetedMax);
  });

  it('ignores duplicate ranks', () => {
    expect(pct(g, g.dupes)).toBe(pct(g));
    expect(pct(g, g.dupes, g.fresh)).toBe(0);
  });

  it.runIf(g.unequipped)('gives an unequipped item with a stored level nothing', () => {
    expect(pct(g, g.unequipped)).toBeCloseTo(100 - g.unequippedLoss!);
  });
});

describe('worked results', () => {
  it('HSR: 92.5 with relics at 80, and 50 with no targets', () => {
    pinned.score = 80;
    expect(pct(HSR)).toBeCloseTo(92.5);
    pinned.score = null;
    expect(calculateCompletion({ ...HSR.built, ...HSR.untargeted }, HSR.parts)).toMatchObject({
      percent: 50,
      missingTargets: ['Light Cone', 'relic'],
      noTargetSet: true,
    });
  });

  it('HSR: names only the relics when just the Light Cone has a target', () => {
    const { missingTargets } = calculateCompletion(
      { ...HSR.built, buildPreferences: HSR.fresh.buildPreferences },
      HSR.parts,
    );
    expect(missingTargets).toEqual(['relic']);
  });

  it('ZZZ: 97 while skills wait on Hamster Cage Passes', () => {
    expect(pct(ZZZ, { skillProgress: 1 })).toBeCloseTo(97);
  });

  it('CZN: 60 with basics and no fragments; levels above the base cap add nothing', () => {
    expect(pct(CZN, { fragments: CZN.fresh.fragments })).toBeCloseTo(60);
    expect(pct(CZN, { level: 62 })).toBeCloseTo(100);
  });

  it('N2E: 55 with basics and nothing equipped', () => {
    const basics = { level: 90, abilitiesMaxed: true, modulesConfigured: true };
    expect(pct(N2E, basics, N2E.fresh)).toBeCloseTo(55);
  });

  it('N2E: 90 with no ranked Arcs, naming only the Arc target', () => {
    const result = calculateCompletion({ ...N2E.built, arcPreferences: [] }, N2E.parts);
    expect(result.percent).toBeCloseTo(90);
    expect(result.missingTargets).toEqual(['Arc']);
  });

  it('N2E: 0.75 of the match part for the #2 Arc, and none of it off-build', () => {
    expect(pct(N2E, { arcPreferences: ['other', 'arc'] })).toBeCloseTo(97.5);
    expect(pct(N2E, { arcPreferences: ['other'] })).toBeCloseTo(90);
  });

  it('R1999: 0.75 of the match part for the #2 psychube, and none of it off-build', () => {
    expect(pct(R1999, { psychubePreferences: ['Other', 'Brave New World'] })).toBeCloseTo(97.5);
    expect(pct(R1999, { psychubePreferences: ['Other'] })).toBeCloseTo(90);
  });

  it('R1999: amplification earns 5 points from A1 to A5', () => {
    expect(pct(R1999, { psychubeAmplification: 1 })).toBeCloseTo(95);
    expect(pct(R1999, { psychubeAmplification: 3 })).toBeCloseTo(97.5);
  });

  it('R1999: shows 88 with neither euphoria nor ranked psychubes, naming the target', () => {
    const result = calculateCompletion(
      { ...R1999.built, hasEuphoria: false, euphoriaStage: 0, psychubePreferences: [] },
      R1999.parts,
    );
    expect(displayCompletion(result.percent)).toBe(88);
    expect(result.missingTargets).toEqual(['Psychube']);
  });

  it('P5X: 25 for perfect cards on a level 1 thief', () => {
    const { revelations, revelationPreferences } = P5X.built;
    expect(pct(P5X, { revelations, revelationPreferences }, P5X.fresh)).toBeCloseTo(25);
  });

  it('P5X: rescales a thief without a Mindscape Core, whose level target is 80', () => {
    const noCore = { hasMindscapeCore: false, mindscapeCoreProgress: 0, level: 80 };
    expect(pct(P5X, noCore)).toBeCloseTo(100);
    expect(pct(P5X, { ...noCore, revelations: P5X.fresh.revelations })).toBeCloseTo(72.22, 1);
    expect(pct(P5X, { ...noCore, ...P5X.untargeted })).toBeCloseTo(72.22, 1);
  });

  it('P5X: raising Mindscape Core progress never lowers completion', () => {
    const steps = [0, 1, 2, 3, 4, 5].map((mindscapeCoreProgress) =>
      pct(P5X, { level: 80, mindscapeCoreProgress }),
    );
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it('P5X: scores the gated rungs by their shares', () => {
    const skills = [0, 1, 2].map((skillProgress) => pct(P5X, { skillProgress }, P5X.fresh));
    [0, 15, 20].forEach((want, i) => expect(skills[i]).toBeCloseTo(want));
    const tree = [0, 1, 2, 3].map((mindscapeProgress) =>
      pct(P5X, { mindscapeProgress }, P5X.fresh),
    );
    [0, 6, 12, 15].forEach((want, i) => expect(tree[i]).toBeCloseTo(want));
  });

  it('R1999: euphoria counts only for arcanists that have it', () => {
    expect(pct(R1999, { euphoriaStage: 0 })).toBeCloseTo(90);
    expect(pct(R1999, { euphoriaStage: 0, hasEuphoria: false })).toBeCloseTo(100);
    expect(pct(R1999, { resonanceLevel: 15 })).toBeCloseTo(100);
  });

  it('AE: 65 with no weapon, and 0.75 of the match part for the #2 weapon', () => {
    expect(pct(AE, { weaponName: null, weaponLevel: 1 })).toBeCloseTo(65);
    expect(pct(AE, { weaponPreferences: [otherWeapon.id, weapon.id] })).toBeCloseTo(97.5);
  });

  it('SP: 97 while Methods are gated at Lv 9', () => {
    expect(pct(SP, { methodProgress: 1 })).toBeCloseTo(97);
  });

  it('SP: 65 with no Implements, and the set match steps', () => {
    expect(pct(SP, implementsOf())).toBeCloseTo(65);
    const part = SP.parts.find((p) => p.id === 'implementSet')!;
    const match = (...sets: (string | null)[]) =>
      part.value({ ...SP.built, ...implementsOf(...sets) });
    expect(match('a', 'a', 'a', 'a')).toBe(1);
    expect(match('b', 'b', 'b', 'b')).toBe(0.75);
    expect(match('c', 'c', 'c', 'c')).toBe(0.5);
    expect(match('d', 'd', 'd', 'd')).toBe(0.5);
    expect(match('c', 'c', 'c', null)).toBe(0.375);
    expect(match('z', 'z', 'z', 'z')).toBe(0);
  });
});
