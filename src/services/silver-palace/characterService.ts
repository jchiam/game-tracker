import { createRosterPersistence } from '@/services/rosterPersistence';
import type { SpCharacterPatch, SpTrackedCharacter } from '@/types';
import { ALL_SP_CHARACTERS, type SpCharacter } from '@/data/silver-palace/characters';

/** Maps each camelCase patch key to its DB column. Schema stays service-private. */
const CHARACTER_COLUMNS: Record<keyof SpCharacterPatch, string> = {
  level: 'level',
  psyche: 'psyche',
  methodProgress: 'method_progress',
  isFavorited: 'is_favorited',
  avatarVariant: 'avatar_variant',
  motiveId: 'motive_id',
  motiveLevel: 'motive_level',
  motiveRank: 'motive_rank',
  motivePreferences: 'motive_preferences',
  implementHead: 'implement_head',
  implementNeck: 'implement_neck',
  implementSecondary: 'implement_secondary',
  implementAccessory: 'implement_accessory',
  implementSetPreferences: 'implement_set_preferences',
  implementComments: 'implement_comments',
};

const svc = createRosterPersistence<SpCharacter, SpTrackedCharacter, SpCharacterPatch>({
  table: 'sp_tracked_characters',
  entityIdColumn: 'character_id',
  catalog: ALL_SP_CHARACTERS,
  columns: CHARACTER_COLUMNS,
  insertDefaults: {
    level: 1,
    psyche: 0,
    method_progress: 0,
    motive_level: 1,
    motive_rank: 1,
  },
  select:
    'id, character_id, level, psyche, method_progress, is_favorited, avatar_variant, motive_id, motive_level, motive_rank, motive_preferences, implement_head, implement_neck, implement_secondary, implement_accessory, implement_set_preferences, implement_comments',
  fromRow: (row, base) => ({
    ...base,
    dbId: row.id,
    isFavorited: !!row.is_favorited,
    level: row.level,
    psyche: row.psyche ?? 0,
    methodProgress: row.method_progress ?? 0,
    avatarVariant: row.avatar_variant ?? null,
    motiveId: row.motive_id ?? null,
    motiveLevel: row.motive_level ?? 1,
    motiveRank: row.motive_rank ?? 1,
    motivePreferences: row.motive_preferences ?? [],
    implementHead: row.implement_head ?? null,
    implementNeck: row.implement_neck ?? null,
    implementSecondary: row.implement_secondary ?? null,
    implementAccessory: row.implement_accessory ?? null,
    implementSetPreferences: row.implement_set_preferences ?? [],
    implementComments: row.implement_comments ?? '',
  }),
});

export const loadCharactersFromDB = svc.load;
export const readCachedRoster = svc.readCached;
export const refreshRosterCache = svc.refreshCache;
export const prefetchRoster = svc.prefetch;
export const rosterQuery = svc.combined;
export const insertCharacter = svc.insert;
export const deleteCharacter = svc.remove;
export const restoreCharacter = svc.restore;
export const updateCharacter = svc.update;
