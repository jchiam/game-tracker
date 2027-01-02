import { describe, it, expect, vi } from 'vitest';
import {
  resolveGlance,
  GLANCE_BUILT_LABEL,
  type GlanceLadder,
  type PriorityEntity,
} from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import type {
  CznTrackedCombatant,
  HsrTrackedCharacter,
  N2ETrackedCharacter,
  P5xTrackedThief,
  R1999TrackedArcanist,
  SpTrackedCharacter,
  ZzzTrackedAgent,
} from '@/types';

/**
 * The per-game Glance Ladder scenarios of `shared-compact-roster`, run through
 * each game's real priority config. Equipment scores are stubbed so a fixture
 * names its grade directly: a full relic / disc / revelation / fragment build
 * would only restate the scoring tests.
 */
const score = vi.hoisted(() => ({ value: -1 }));
vi.mock('@/utils/relicScoring', () => ({ calculateRelicScore: () => score.value }));
vi.mock('@/utils/discScoring', () => ({ calculateDiscScore: () => score.value }));
vi.mock('@/utils/revelationScoring', () => ({ calculateRevelationScore: () => score.value }));
vi.mock('@/utils/fragmentScoring', () => ({ calculateFragmentScore: () => score.value }));

import { CZN_PRIORITY_CONFIG } from '@/pages/chaos-zero-nightmare/priorityGaps';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';
import { N2E_PRIORITY_CONFIG } from '@/pages/neverness-to-everness/priorityGaps';
import { P5X_PRIORITY_CONFIG } from '@/pages/persona-5-phantom-x/priorityGaps';
import { R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';

/** Score that grades B (below the A pass grade) and S (passes). */
const GRADE_B = 60;
const GRADE_S = 95;

function glance<E extends PriorityEntity>(
  config: PriorityViewConfig<E>,
  entity: Partial<E>,
  scoreValue = -1,
) {
  score.value = scoreValue;
  return resolveGlance(entity as E, config.rules, config.glance!.order);
}

/** One filled gear slot, in the `setId` shape HSR, CZN, and P5X share. */
const piece = { setId: 'x', mainStat: null, subStats: [] };

const ladderId = (l: GlanceLadder) => (l.kind === 'ladder' ? l.id : GLANCE_BUILT_LABEL);

describe('glance ladder scenarios on the real game configs', () => {
  describe('P5X', () => {
    const thief = (over: Partial<P5xTrackedThief>): Partial<P5xTrackedThief> => ({
      level: 80,
      skillProgress: 2,
      mindscapeProgress: 3,
      hasMindscapeCore: false,
      mindscapeCoreProgress: 0,
      weaponLevel: 80,
      revelations: { sun: piece, moon: piece, star: piece, sky: piece, space: piece },
      ...over,
    });

    it('shows Mindscape once skills are maxed', () => {
      expect(ladderId(glance(P5X_PRIORITY_CONFIG, thief({ mindscapeProgress: 0 })))).toBe(
        'mindscape',
      );
    });

    it('shows skills before an open Mindscape', () => {
      expect(
        ladderId(glance(P5X_PRIORITY_CONFIG, thief({ skillProgress: 0, mindscapeProgress: 0 }))),
      ).toBe('skills');
    });

    it('skips Mindscape Core for a thief without one, down to revelations', () => {
      expect(ladderId(glance(P5X_PRIORITY_CONFIG, thief({}), GRADE_B))).toBe('revelations');
    });

    it('shows empty card slots before the revelation score', () => {
      const revelations = { sun: piece, moon: piece, star: piece, sky: piece, space: null };
      expect(glance(P5X_PRIORITY_CONFIG, thief({ revelations }), GRADE_B)).toMatchObject({
        id: 'revelationSlots',
        label: 'Revelations 4/5',
      });
    });

    it('shows the weapon level only once every ladder is closed', () => {
      expect(ladderId(glance(P5X_PRIORITY_CONFIG, thief({ weaponLevel: 1 }), GRADE_B))).toBe(
        'revelations',
      );
      expect(ladderId(glance(P5X_PRIORITY_CONFIG, thief({ weaponLevel: 1 }), GRADE_S))).toBe(
        'weaponLevel',
      );
      expect(glance(P5X_PRIORITY_CONFIG, thief({}), GRADE_S)).toEqual({ kind: 'built' });
    });
  });

  it('ZZZ: a pass-gated skills ladder carries the Hamster Cage Pass icon', () => {
    const ladder = glance(ZZZ_PRIORITY_CONFIG, {
      level: 60,
      skillProgress: 1,
      coreSkill: 6,
    } satisfies Partial<ZzzTrackedAgent>);
    expect(ladder).toMatchObject({ kind: 'ladder', id: 'skills', label: 'Skills gated' });
    expect(ladder.kind === 'ladder' && ladder.icon?.alt).toMatch(/Hamster Cage Pass/);
  });

  it('HSR: is Built only with a maxed Light Cone too, not when it is missing', () => {
    const char: Partial<HsrTrackedCharacter> = {
      level: 80,
      tracesAttained: true,
      lightConeId: 'cone',
      lightConeLevel: 80,
      relics: { head: piece, hands: piece, body: piece, feet: piece, sphere: piece, rope: piece },
    };
    expect(glance(HSR_PRIORITY_CONFIG, char, GRADE_S)).toEqual({ kind: 'built' });
    const noCone = { ...char, lightConeId: null };
    expect(glance(HSR_PRIORITY_CONFIG, noCone, GRADE_S)).toMatchObject({
      kind: 'ladder',
      label: 'No Light Cone',
    });
    expect(ladderId(glance(HSR_PRIORITY_CONFIG, noCone, GRADE_B))).toBe('relics');
  });

  it('CZN: a combatant with no Partner shows its fragments ladder first', () => {
    const combatant: Partial<CznTrackedCombatant> = {
      level: 60,
      potentialAttained: true,
      partnerId: null,
      partnerLevel: 1,
      fragments: { 1: piece, 2: piece, 3: piece, 4: piece, 5: piece, 6: piece },
    };
    expect(ladderId(glance(CZN_PRIORITY_CONFIG, combatant, GRADE_B))).toBe('fragments');
    expect(ladderId(glance(CZN_PRIORITY_CONFIG, combatant, GRADE_S))).toBe('partner');
  });

  it('N2E: abilities not maxed shows before unconfigured modules', () => {
    const character: Partial<N2ETrackedCharacter> = {
      level: 90,
      abilitiesMaxed: false,
      modulesConfigured: false,
      arcId: null,
      arcLevel: 1,
      cartridgeId: null,
      cartridgeRarity: null,
      cartridgeMainStat: null,
      cartridgeLevel: 0,
      cartridgeSubStats: [],
      cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [], comments: '' },
    };
    expect(ladderId(glance(N2E_PRIORITY_CONFIG, character))).toBe('abilities');
  });

  it('N2E: a level 1 character with every ladder closed shows its level, not Built', () => {
    const character: Partial<N2ETrackedCharacter> = {
      level: 1,
      abilitiesMaxed: true,
      modulesConfigured: true,
      arcId: null,
      arcLevel: 1,
      cartridgeId: null,
      cartridgeRarity: null,
      cartridgeMainStat: null,
      cartridgeLevel: 0,
      cartridgeSubStats: [],
      cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [], comments: '' },
    };
    expect(glance(N2E_PRIORITY_CONFIG, character)).toMatchObject({ id: 'level', label: 'Lv 1/90' });
  });

  it('R1999: resonance below target shows before an open euphoria', () => {
    const arcanist: Partial<R1999TrackedArcanist> = {
      level: 60,
      resonanceLevel: 7,
      hasEuphoria: true,
      euphoriaStage: 0,
      psychubeName: null,
    };
    expect(glance(R1999_PRIORITY_CONFIG, arcanist)).toMatchObject({
      kind: 'ladder',
      id: 'resonance',
      label: 'Resonance 7/10',
    });
  });

  it('SP: shows the Methods ladder, then the implements ladder for three of four slots', () => {
    const character: Partial<SpTrackedCharacter> = {
      level: 60,
      methodProgress: 2,
      motiveId: null,
      implementHead: 'a',
      implementNeck: 'a',
      implementSecondary: 'a',
      implementAccessory: null,
      implementSetPreferences: ['a'],
    };
    expect(glance(SP_PRIORITY_CONFIG, character)).toMatchObject({
      kind: 'ladder',
      id: 'implements',
      label: 'Implements 3/4',
    });
    expect(ladderId(glance(SP_PRIORITY_CONFIG, { ...character, methodProgress: 0 }))).toBe(
      'methods',
    );
    const gated = glance(SP_PRIORITY_CONFIG, { ...character, methodProgress: 1 });
    expect(gated).toMatchObject({ id: 'methods', label: 'Methods gated' });
    expect(gated).not.toHaveProperty('icon');
  });
});
