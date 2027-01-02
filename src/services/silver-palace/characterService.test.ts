import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createBuilder } from '@/test/mocks/supabase';
import type { SpCharacter } from '@/data/silver-palace/characters';

// Config-wiring tests only — generic CRUD behaviour (DB-disabled early returns,
// error rethrow, catalog merge, profile upsert) is covered by rosterPersistence.test.ts.
// The catalog is replaced with a fixture so the generated data file can change freely.
const catalog: SpCharacter[] = [
  {
    id: 'test-hero',
    name: 'Test Hero',
    rarity: 5,
    attribute: 'Ignis',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/test-hero.webp',
    variants: [
      {
        id: 'male',
        label: 'Male',
        imageUrl: '/assets/silver-palace/characters/test-hero--male.webp',
      },
      {
        id: 'female',
        label: 'Female',
        imageUrl: '/assets/silver-palace/characters/test-hero--female.webp',
      },
    ],
  },
];

describe('sp characterService', () => {
  let mockFrom: ReturnType<typeof vi.fn>;
  let mockRpc: ReturnType<typeof vi.fn>;
  let service: typeof import('@/services/silver-palace/characterService');

  const first = catalog[0];

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');

    mockFrom = vi.fn().mockReturnValue(createBuilder());
    mockRpc = vi.fn().mockResolvedValue({ data: null, error: null });

    vi.doMock('@/lib/supabase', () => ({
      supabase: { from: mockFrom, rpc: mockRpc },
    }));
    vi.doMock('@/data/silver-palace/characters', () => ({ ALL_SP_CHARACTERS: catalog }));

    service = await import('@/services/silver-palace/characterService');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('loadCharactersFromDB transforms DB rows into SpTrackedCharacter objects', async () => {
    const dbRow = {
      id: 'db-uuid-1',
      character_id: first.id,
      level: 80,
      psyche: 6,
      method_progress: 1,
      is_favorited: true,
      avatar_variant: 'female',
      motive_id: 'motive-a',
      motive_level: 70,
      motive_rank: 5,
      motive_preferences: ['motive-a', 'motive-b'],
    };

    mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

    const result = (await service.loadCharactersFromDB('user-1')).live;

    expect(mockFrom).toHaveBeenCalledWith('sp_tracked_characters');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(first.id);
    expect(result[0].dbId).toBe('db-uuid-1');
    expect(result[0].level).toBe(80);
    expect(result[0].psyche).toBe(6);
    expect(result[0].methodProgress).toBe(1);
    expect(result[0].isFavorited).toBe(true);
    expect(result[0].avatarVariant).toBe('female');
    expect(result[0].motiveId).toBe('motive-a');
    expect(result[0].motiveLevel).toBe(70);
    expect(result[0].motiveRank).toBe(5);
    expect(result[0].motivePreferences).toEqual(['motive-a', 'motive-b']);
    // Catalog fields merged from ALL_SP_CHARACTERS.
    expect(result[0].name).toBe(first.name);
    expect(result[0].attribute).toBe(first.attribute);
    expect(result[0].identity).toBe(first.identity);
    expect(result[0].variants).toEqual(first.variants);
  });

  it('loadCharactersFromDB selects every tracked column', async () => {
    const builder = createBuilder({ data: [], error: null });
    mockFrom.mockReturnValue(builder);

    await service.loadCharactersFromDB('user-1');

    expect(String(builder.select.mock.calls[0][0])).toContain(
      'id, character_id, level, psyche, method_progress, is_favorited, avatar_variant, motive_id, motive_level, motive_rank, motive_preferences',
    );
  });

  it('loadCharactersFromDB defaults psyche to 0 and the favorite flag to false when columns are null', async () => {
    const dbRow = {
      id: 'db-uuid-1',
      character_id: first.id,
      level: 1,
      psyche: null,
      is_favorited: null,
    };
    mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

    const result = (await service.loadCharactersFromDB('user-1')).live;

    expect(result[0].psyche).toBe(0);
    expect(result[0].isFavorited).toBe(false);
  });

  it('loadCharactersFromDB defaults the avatar and Motive fields when the columns are absent', async () => {
    const bareRow = {
      id: 'db-uuid-1',
      character_id: first.id,
      level: 10,
      psyche: 1,
      is_favorited: false,
    };
    mockFrom.mockReturnValue(createBuilder({ data: [bareRow], error: null }));

    const result = (await service.loadCharactersFromDB('user-1')).live;

    expect(result[0].methodProgress).toBe(0);
    expect(result[0].avatarVariant).toBeNull();
    expect(result[0].motiveId).toBeNull();
    expect(result[0].motiveLevel).toBe(1);
    expect(result[0].motiveRank).toBe(1);
    expect(result[0].motivePreferences).toEqual([]);
  });

  it('insertCharacter inserts the entity FK column and configured defaults', async () => {
    const characterBuilder = createBuilder({ data: { id: 'new-db-id' }, error: null });
    const profileBuilder = createBuilder({ data: null, error: null });

    mockFrom.mockImplementation((table: string) =>
      table === 'sp_tracked_characters' ? characterBuilder : profileBuilder,
    );

    const result = await service.insertCharacter('user-1', first.id);

    expect(characterBuilder.insert).toHaveBeenCalledWith({
      profile_id: 'user-1',
      character_id: first.id,
      level: 1,
      psyche: 0,
      method_progress: 0,
      motive_level: 1,
      motive_rank: 1,
    });
    expect(result).toBe('new-db-id');
  });

  it('updateCharacter maps camelCase patch to snake_case columns', async () => {
    const builder = createBuilder({ data: null, error: null });
    mockFrom.mockReturnValue(builder);

    await service.updateCharacter('db-uuid-1', {
      level: 50,
      psyche: 2,
      methodProgress: 2,
      isFavorited: true,
      avatarVariant: 'male',
      motiveId: 'motive-a',
      motiveLevel: 30,
      motiveRank: 2,
      motivePreferences: ['motive-a'],
    });

    expect(mockFrom).toHaveBeenCalledWith('sp_tracked_characters');
    expect(builder.update).toHaveBeenCalledWith({
      level: 50,
      psyche: 2,
      method_progress: 2,
      is_favorited: true,
      avatar_variant: 'male',
      motive_id: 'motive-a',
      motive_level: 30,
      motive_rank: 2,
      motive_preferences: ['motive-a'],
    });
    expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
  });

  it('updateCharacter writes null for a cleared avatar and an unequipped Motive', async () => {
    const builder = createBuilder({ data: null, error: null });
    mockFrom.mockReturnValue(builder);

    await service.updateCharacter('db-uuid-1', { avatarVariant: null, motiveId: null });

    expect(builder.update).toHaveBeenCalledWith({ avatar_variant: null, motive_id: null });
  });

  it('loadCharactersFromDB maps the Implement columns', async () => {
    const dbRow = {
      id: 'db-uuid-1',
      character_id: first.id,
      level: 1,
      psyche: 0,
      is_favorited: false,
      implement_head: 'set-a',
      implement_neck: 'set-a',
      implement_secondary: null,
      implement_accessory: 'set-b',
      implement_set_preferences: ['set-a', 'set-b'],
      implement_comments: 'crit first',
    };
    mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

    const [result] = (await service.loadCharactersFromDB('user-1')).live;

    expect(result).toMatchObject({
      implementHead: 'set-a',
      implementNeck: 'set-a',
      implementSecondary: null,
      implementAccessory: 'set-b',
      implementSetPreferences: ['set-a', 'set-b'],
      implementComments: 'crit first',
    });
  });

  it('loadCharactersFromDB selects the Implement columns', async () => {
    const builder = createBuilder({ data: [], error: null });
    mockFrom.mockReturnValue(builder);

    await service.loadCharactersFromDB('user-1');

    expect(String(builder.select.mock.calls[0][0])).toContain(
      'implement_head, implement_neck, implement_secondary, implement_accessory, implement_set_preferences, implement_comments',
    );
  });

  it('loadCharactersFromDB loads a row without Implement columns with empty slots, preferences and comments', async () => {
    const bareRow = { id: 'db-uuid-1', character_id: first.id, level: 10, psyche: 1 };
    mockFrom.mockReturnValue(createBuilder({ data: [bareRow], error: null }));

    const [result] = (await service.loadCharactersFromDB('user-1')).live;

    expect(result.implementHead).toBeNull();
    expect(result.implementNeck).toBeNull();
    expect(result.implementSecondary).toBeNull();
    expect(result.implementAccessory).toBeNull();
    expect(result.implementSetPreferences).toEqual([]);
    expect(result.implementComments).toBe('');
  });

  it('updateCharacter maps the Implement patch keys to their columns', async () => {
    const builder = createBuilder({ data: null, error: null });
    mockFrom.mockReturnValue(builder);

    await service.updateCharacter('db-uuid-1', {
      implementHead: 'set-a',
      implementNeck: null,
      implementSecondary: 'set-a',
      implementAccessory: 'set-a',
      implementSetPreferences: ['set-a'],
      implementComments: 'note',
    });

    expect(builder.update).toHaveBeenCalledWith({
      implement_head: 'set-a',
      implement_neck: null,
      implement_secondary: 'set-a',
      implement_accessory: 'set-a',
      implement_set_preferences: ['set-a'],
      implement_comments: 'note',
    });
  });

  it('deleteCharacter targets sp_tracked_characters by row id as a soft delete', async () => {
    const builder = createBuilder({ data: null, error: null });
    mockFrom.mockReturnValue(builder);

    await service.deleteCharacter('db-uuid-1');

    expect(mockFrom).toHaveBeenCalledWith('sp_tracked_characters');
    expect(builder.delete).not.toHaveBeenCalled();
    expect(builder.update).toHaveBeenCalledWith({ deleted_at: expect.any(String) });
    expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
  });
});
