import { type Character } from '@/data/honkai-star-rail/characters';
import { type EquippedRelic } from '@/data/honkai-star-rail/relics';
import { type Arcanist } from '@/data/reverse1999/arcanists';
import { type N2ECharacter } from '@/data/neverness-to-everness/characters';
import { type AeOperator } from '@/data/arknights-endfield/operators';
import { type P5xThief } from '@/data/persona-5-phantom-x/thieves';
import { type ZzzAgent } from '@/data/zenless-zone-zero/agents';
import { type ZzzDiscSlot, type ZzzEquippedDisc } from '@/data/zenless-zone-zero/discs';
import { type CznCombatant } from '@/data/chaos-zero-nightmare/combatants';
import {
  type CznEquippedFragment,
  type CznFragmentSlot,
} from '@/data/chaos-zero-nightmare/fragments';
import { type SpCharacter } from '@/data/silver-palace/characters';
import { type EquippedRevelation } from '@/data/persona-5-phantom-x/revelations';
import { type DgmProduct } from '@/data/digimon/products';

/** One entry in a build/cartridge stat-preference priority chain. */
export interface StatPreference {
  stat: string;
  operator: string | null;
  orderIndex: number;
}

/**
 * One saved Party/Lineup member. `entityId` is the catalog id of the tracked
 * entity regardless of game (character/arcanist/operator) — the per-game DB
 * column name is mapped at the party-persistence seam (`memberFromRow` /
 * `memberToRow`).
 */
export interface PartyMember {
  entityId: string;
  slotIndex: number; // 0-based; per-game range (0–3 for 4-slot games, 0–2 for ZZZ)
}

/**
 * A saved Party/Lineup, shared across all games. `tier` and `isFavorited`
 * exist for the games whose party tables carry them (all games); they
 * stay undefined for any game whose config leaves the columns off.
 * `companionId` is the party-level Companion Slot pick (ZZZ Bangboo) for
 * games whose `PartyViewConfig` declares a `companionSlot` — a catalog id
 * persisted as one column on the parties table, never a member row.
 */
export interface Party {
  id: string;
  profileId: string;
  name: string;
  notes: string | null;
  tier?: string | null;
  isFavorited?: boolean;
  companionId?: string | null;
  members: PartyMember[];
  createdAt: string;
}

/**
 * Outcome of a party save. Never rejects — the save chain has no catch.
 * `partyId` is null when the save failed. The party row and its members are
 * written in one atomic RPC, so a non-null id means both persisted.
 */
export interface PartySaveResult {
  partyId: string | null;
}

export interface HsrTrackedCharacter extends Character {
  dbId?: string;
  isFavorited: boolean;
  level: number;
  eidolon: number; // 0–6 (duplicate rank, shown as E0–E6)
  tracesAttained: boolean;
  /** Cosmetic: render the alternate-gender portrait (Trailblazer forms only). */
  useAltPortrait: boolean;
  lightConeId: string | null; // catalog id of equipped Light Cone (from light_cones.ts)
  lightConeLevel: number; // 1–80
  lightConeSuperimposition: number; // 1–5 (S1–S5)
  lightConePreferences: string[]; // ordered ALL_LIGHT_CONES ids, highest priority first, no duplicates
  relics: {
    head: EquippedRelic | null;
    hands: EquippedRelic | null;
    body: EquippedRelic | null;
    feet: EquippedRelic | null;
    sphere: EquippedRelic | null;
    rope: EquippedRelic | null;
  };
  buildPreferences: {
    mainStats: {
      body: StatPreference[];
      feet: StatPreference[];
      sphere: StatPreference[];
      rope: StatPreference[];
    };
    subStats: StatPreference[];
    /** Preferred 4-piece relic set (head/hands/body/feet) — single choice, feeds the set-term score. */
    relicSetId?: string | null;
    /** Preferred 2-piece planar ornament set (sphere/rope) — single choice, feeds the set-term score. */
    planarSetId?: string | null;
    comments?: string;
  };
}

/** Typed partial update for an HSR tracked character row (camelCase keys). */
export interface HsrCharacterPatch {
  level?: number;
  eidolon?: number;
  tracesAttained?: boolean;
  isFavorited?: boolean;
  lightConeId?: string | null;
  lightConeLevel?: number;
  lightConeSuperimposition?: number;
  lightConePreferences?: string[];
  useAltPortrait?: boolean;
}

export interface R1999TrackedArcanist extends Arcanist {
  dbId?: string;
  isFavorited: boolean;
  level: number;
  portraitLevel: number; // 0–5 (varies by rarity: 6★=5, 5★=3, 4★=2, 3★=1)
  resonanceLevel: number; // 0–15 (recommended stop at 10 for max 7x7 grid)
  euphoriaStage: number; // 0–4 (post-v2.0 "E" system upgrade stages)
  psychubeName: string | null; // name of equipped Psychube — stable key (from psychubes.ts)
  psychubeLevel: number; // 1–60
  psychubeAmplification: number; // 1–5 (A1–A5)
  psychubePreferences: string[]; // ordered ALL_PSYCHUBES names, highest priority first, no duplicates
}

/** Typed partial update for an R1999 tracked arcanist row (camelCase keys). */
export interface R1999ArcanistPatch {
  level?: number;
  portraitLevel?: number;
  resonanceLevel?: number;
  euphoriaStage?: number;
  psychubeName?: string | null;
  psychubeLevel?: number;
  psychubeAmplification?: number;
  psychubePreferences?: string[];
  isFavorited?: boolean;
}

export interface N2ETrackedCharacter extends N2ECharacter {
  dbId?: string;
  isFavorited: boolean;
  level: number;
  modulesConfigured: boolean; // flag-only: modules system tracked as done/not-done
  abilitiesMaxed: boolean; // flag-only: all four combat abilities at max level
  awakening: boolean[]; // 6 individual toggle slots
  arcId: string | null;
  arcLevel: number;
  arcTier: number; // 1–5 (T1–T5)
  arcPreferences: string[]; // ordered ALL_ARCS ids, highest priority first, no duplicates
  cartridgeId: string | null; // e.g. 'Cosmos_orange'
  cartridgeRarity: string | null; // 'B' | 'A' | 'S'
  cartridgeLevel: number; // 0–20
  cartridgeMainStat: string | null;
  cartridgeSubStats: string[]; // up to 4 stat type strings
  cartridgePreferences: {
    cartridgeId: string | null;
    mainStats: StatPreference[];
    subStats: StatPreference[];
    comments?: string;
  };
}

/** Typed partial update for an N2E tracked character row (camelCase keys). */
export interface N2ECharacterPatch {
  level?: number;
  modulesConfigured?: boolean;
  abilitiesMaxed?: boolean;
  awakening?: boolean[];
  arcId?: string | null;
  arcLevel?: number;
  arcTier?: number;
  arcPreferences?: string[];
  cartridgeId?: string | null;
  cartridgeRarity?: string | null;
  cartridgeLevel?: number;
  cartridgeMainStat?: string | null;
  cartridgeSubStats?: string[];
  isFavorited?: boolean;
}

/** Patch shape for the N2E cartridge-equip callback (`onSaveCartridge`). */
export type N2ECartridgePatch = Pick<
  N2ECharacterPatch,
  'cartridgeId' | 'cartridgeRarity' | 'cartridgeLevel' | 'cartridgeMainStat' | 'cartridgeSubStats'
>;

export interface AeTrackedOperator extends AeOperator {
  dbId?: string;
  isFavorited: boolean;
  level: number; // 1–90
  phase: number; // Potential, 0–5 (raised by duplicate copies)
  skillsMaxed: boolean;
  weaponName: string | null; // display name from ALL_WEAPONS
  weaponLevel: number; // 1–90
  weaponPreferences: string[]; // ordered ALL_WEAPONS ids, highest priority first, no duplicates
}

export interface AeOperatorPatch {
  level?: number;
  phase?: number;
  skillsMaxed?: boolean;
  weaponName?: string | null;
  weaponLevel?: number;
  weaponPreferences?: string[];
  isFavorited?: boolean;
}

/** Patch shape for the AE operator weapon-equip callback (`onUpdateWeapon`). */
export type AeWeaponPatch = Pick<AeOperatorPatch, 'weaponName' | 'weaponLevel'>;

export interface ZzzDiscBuildPreferences {
  mainStats: {
    4: StatPreference[];
    5: StatPreference[];
    6: StatPreference[];
  };
  subStats: StatPreference[];
  /** Preferred 4-piece Drive Disc suit — single choice, feeds the set-term score. */
  discSuit4Id?: string | null;
  /** Preferred 2-piece Drive Disc suit — may equal discSuit4Id (6pc of one suit). */
  discSuit2Id?: string | null;
  comments?: string;
}

export interface ZzzTrackedAgent extends ZzzAgent {
  dbId?: string;
  isFavorited: boolean;
  level: number; // 1–60 (live cap)
  mindscape: number; // 0–6 (Mindscape Cinema, shown as M0–M6)
  coreSkill: number; // 0–6: 0 unenhanced, 1–6 shown as the A→F letter rungs (A first, F max)
  /**
   * Aggregate combat-skill progress: 0 not started, 1 all five skills at the
   * base Lv. 11 cap waiting on Hamster Cage Passes, 2 Pass-maxed to Lv. 12.
   * Per-skill levels are not tracked, and the Mindscape 3/5 bonus that pushes
   * skills past the base cap is derived from `mindscape`, never entered.
   */
  skillProgress: number;
  /** Equipped Drive Discs by slot; null = empty slot (never a sentinel object). */
  discs: Record<ZzzDiscSlot, ZzzEquippedDisc | null>;
  buildPreferences: ZzzDiscBuildPreferences;
  wEngineId: string | null; // catalog id of equipped W-Engine (from wengines.ts)
  wEngineLevel: number; // 0–60 (engines start at level 0)
  wEnginePhase: number; // 1–5 (P1–P5)
  wEnginePreferences: string[]; // ordered ALL_ZZZ_WENGINES ids, highest priority first, no duplicates
}

/** Typed partial update for a ZZZ tracked agent row (camelCase keys). */
export interface ZzzAgentPatch {
  level?: number;
  mindscape?: number;
  coreSkill?: number;
  skillProgress?: number;
  isFavorited?: boolean;
  wEngineId?: string | null;
  wEngineLevel?: number;
  wEnginePhase?: number;
  wEnginePreferences?: string[];
}

export interface CznTrackedCombatant extends CznCombatant {
  dbId?: string;
  isFavorited: boolean;
  level: number; // 1–62 (base cap 60 + 2 from Unconscious Awakening; per-combatant cap is not tracked)
  ego: number; // 0–6 Manifest Ego rank (dupe unlocks), shown as T0–T6
  /** Whole Potential tree unlocked — a boolean like HSR tracesAttained; nodes are not tracked. */
  potentialAttained: boolean;
  /** Equipped Partner — ALL_CZN_PARTNERS id (kebab slug of the name), or null when none. */
  partnerId: string | null;
  partnerLevel: number; // 1–60
  partnerEgo: number; // 0–4 Partner Manifest Ego rank (dupe unlocks), shown as T0–T4
  /** Ordered ALL_CZN_PARTNERS ids, highest priority first, no duplicates. */
  partnerPreferences: string[];
  /** Equipped Memory Fragments by slot; null = empty slot (never a sentinel object). */
  fragments: Record<CznFragmentSlot, CznEquippedFragment | null>;
  fragmentPreferences: CznFragmentBuildPreferences;
}

export interface CznFragmentBuildPreferences {
  mainStats: {
    4: StatPreference[];
    5: StatPreference[];
    6: StatPreference[];
  };
  subStats: StatPreference[];
  /**
   * Target-set composition — ordered ALL_CZN_FRAGMENT_SETS ids, no duplicates,
   * whose `pieces` sum to at most 6 (e.g. 4+2 or 2+2+2). Order is display only.
   */
  targetSetIds: string[];
  comments?: string;
}

/** Typed partial update for a CZN tracked combatant row (camelCase keys). */
export interface CznCombatantPatch {
  level?: number;
  ego?: number;
  potentialAttained?: boolean;
  partnerId?: string | null;
  partnerLevel?: number;
  partnerEgo?: number;
  partnerPreferences?: string[];
  isFavorited?: boolean;
}

/** Patch shape for the CZN Partner-equip callback (`onUpdatePartner`). */
export type CznPartnerPatch = Pick<CznCombatantPatch, 'partnerId' | 'partnerLevel' | 'partnerEgo'>;

export interface SpTrackedCharacter extends SpCharacter {
  dbId?: string;
  isFavorited: boolean;
  level: number; // 1–80
  psyche: number; // 0–6 Psyche rank (dupe unlocks), shown as P0–P6
  /**
   * Aggregate Method (skill) progress, base levels only: 0 not all four at
   * Lv 9, 1 all four at Lv 9 waiting on rare items, 2 all four at Lv 10. Per-Method levels are not tracked.
   */
  methodProgress: number;
  /** Chosen SpCharacterVariant id for a character with `variants`; null (or a stale id) means the first variant. */
  avatarVariant: string | null;
  /** Equipped Motive — ALL_SP_MOTIVES id (source slug), or null when none. */
  motiveId: string | null;
  motiveLevel: number; // 1–80
  motiveRank: number; // 1–5 refinement rank (copies owned), shown as R1–R5
  /** Ordered ALL_SP_MOTIVES ids, highest priority first, no duplicates. */
  motivePreferences: string[];
  /** Equipped Implement set per slot — ALL_SP_IMPLEMENT_SETS id, or null when the slot is empty. Set only; a piece is fixed by set and slot. */
  implementHead: string | null;
  implementNeck: string | null;
  implementSecondary: string | null;
  implementAccessory: string | null;
  /** Ordered ALL_SP_IMPLEMENT_SETS ids, highest priority first, no duplicates. */
  implementSetPreferences: string[];
  implementComments: string;
}

/** Typed partial update for a Silver Palace tracked character row (camelCase keys). */
export interface SpCharacterPatch {
  level?: number;
  psyche?: number;
  methodProgress?: number;
  avatarVariant?: string | null;
  motiveId?: string | null;
  motiveLevel?: number;
  motiveRank?: number;
  motivePreferences?: string[];
  implementHead?: string | null;
  implementNeck?: string | null;
  implementSecondary?: string | null;
  implementAccessory?: string | null;
  implementSetPreferences?: string[];
  implementComments?: string;
  isFavorited?: boolean;
}

/** Patch shape for the Silver Palace Motive-equip callback (`onUpdateMotive`). */
export type SpMotivePatch = Pick<SpCharacterPatch, 'motiveId' | 'motiveLevel' | 'motiveRank'>;

export interface P5xRevelationPreferences {
  heavensSetId: string | null;
  spaceSetId: string | null;
  mainStats: {
    moon: StatPreference[];
    star: StatPreference[];
    sky: StatPreference[];
  };
  subStats: StatPreference[];
  comments: string;
}

export interface P5xTrackedThief extends P5xThief {
  dbId?: string;
  isFavorited: boolean;
  level: number; // 1–100; live cap 80/90/100 derived from Mindscape Core (p5xLevelCap), never clamped to it
  awareness: number; // 0–6 (A0–A6 duplicate ranks)
  skillProgress: number; // 0 not started, 1 skills at the Lv8 incense cap, 2 rose-maxed past the gate to Lv10
  mindscapeProgress: number; // 0 not started, 1 Outer maxed (Inner pending), 2 Inner common nodes done — Venus Gem-gated, 3 whole tree (Inner gates behind Outer)
  mindscapeCoreProgress: number; // 0 none, 1 Strengthen Mindscape, 2 Increase Level Cap 1, 3 Increase Level Cap 2, 4 Enhance Attribute 1, 5 Enhance Attribute 2 (Add Skill stages not yet tracked)
  weaponRarity: number; // 2–5★ equipped weapon rarity; every thief has a 2★ from day one
  weaponLevel: number; // 1–80 (shared across all weapons on the same thief)
  weaponForge: number; // 0–6 (dupe-based forge level)
  revelations: {
    sun: EquippedRevelation | null;
    moon: EquippedRevelation | null;
    star: EquippedRevelation | null;
    sky: EquippedRevelation | null;
    space: EquippedRevelation | null;
  };
  revelationPreferences: P5xRevelationPreferences;
}

/** Typed partial update for a P5X tracked thief row (camelCase keys). */
export interface P5xThiefPatch {
  level?: number;
  awareness?: number;
  isFavorited?: boolean;
  skillProgress?: number;
  mindscapeProgress?: number;
  mindscapeCoreProgress?: number;
  weaponRarity?: number;
  weaponLevel?: number;
  weaponForge?: number;
}

// ── Digimon (dgm) — collection modality ──────────────────────────────────

/**
 * Condition of one copy: sealed = shrink-wrap intact, never opened (not
 * playable); boxed = opened, box kept; loose = device only.
 */
export type DgmCondition = 'sealed' | 'boxed' | 'loose';
/** How many copies of a variant the collector holds in each condition. */
export type DgmCopyCounts = Record<DgmCondition, number>;
/** Derived, never stored: owned > wishlist > interested (tracked, no variant set). */
export type DgmOwnership = 'owned' | 'wishlist' | 'interested';

/**
 * One variant's state: copy counts per condition plus an independent wishlist
 * flag (a variant can be owned and still wanted). The row exists only while
 * it is wishlisted or holds at least one copy.
 */
export interface DgmTrackedVariant {
  wishlist: boolean;
  copies: DgmCopyCounts;
}

/**
 * A tracked product: the collector's record for one release and all of its
 * colourway / regional variants. `variantState` is keyed by variant id; a
 * missing key means the variant holds no copies and is not wishlisted. `progress`
 * holds the checked progress-guide item ids (Game Progress in CONTEXT.md).
 */
export interface DgmTrackedProduct extends DgmProduct {
  dbId?: string;
  isFavorited: boolean;
  notes: string;
  progress: string[];
  variantState: Record<string, DgmTrackedVariant>;
}

export interface DgmProductPatch {
  notes?: string;
  isFavorited?: boolean;
  progress?: string[];
}

/**
 * An inline image led before a short text label (StatChip, SegmentedButtons
 * option). `alt` is empty when the text already names what the image shows,
 * and names it otherwise (two chips both reading "Gated").
 */
export interface InlineIcon {
  src: string;
  alt: string;
}
