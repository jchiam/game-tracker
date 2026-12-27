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
vi.mock('@/utils/buildScore', () => ({ calculateBuildScore: () => score.value }));
vi.mock('@/utils/zzzBuildScore', () => ({ calculateZzzBuildScore: () => score.value }));
vi.mock('@/utils/revelationScoring', () => ({ calculateRevelationScore: () => score.value }));
vi.mock('@/utils/cznBuildScore', () => ({ calculateCznBuildScore: () => score.value }));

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

const ladderId = (l: GlanceLadder) => (l.kind === 'ladder' ? l.id : GLANCE_BUILT_LABEL);

describe('glance ladder scenarios on the real game configs', () => {
  describe('P5X', () => {
    const thief = (over: Partial<P5xTrackedThief>): Partial<P5xTrackedThief> => ({
      level: 80,
      skillProgress: 2,
      mindscapeProgress: 3,
      hasMindscapeCore: false,
      mindscapeCoreProgress: 0,
      weaponLevel: 1,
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

    it('never shows the weapon level (not in the order)', () => {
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

  it('HSR: traces attained and relics at the pass grade, with no Light Cone, is Built', () => {
    const char: Partial<HsrTrackedCharacter> = {
      level: 80,
      tracesAttained: true,
      lightConeId: null,
      lightConeLevel: 1,
    };
    expect(glance(HSR_PRIORITY_CONFIG, char, GRADE_S)).toEqual({ kind: 'built' });
    expect(ladderId(glance(HSR_PRIORITY_CONFIG, char, GRADE_B))).toBe('relics');
  });

  it('CZN: a combatant with no Partner shows fragments or Built, never No Partner', () => {
    const combatant: Partial<CznTrackedCombatant> = {
      level: 60,
      potentialAttained: true,
      partnerId: null,
      partnerLevel: 1,
    };
    expect(ladderId(glance(CZN_PRIORITY_CONFIG, combatant, GRADE_B))).toBe('fragments');
    expect(glance(CZN_PRIORITY_CONFIG, combatant, GRADE_S)).toEqual({ kind: 'built' });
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

  it('SP: three of four Implement slots filled shows the implements ladder', () => {
    const character: Partial<SpTrackedCharacter> = {
      level: 60,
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
  });
});
