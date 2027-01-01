import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createBuilder } from '@/test/mocks/supabase';

// Config-wiring + game-specific write tests only — generic CRUD behaviour and
// savePreferenceRows failure/DB-disabled paths are covered by rosterPersistence.test.ts.
// upsertRelic/deleteRelic own their DB_ENABLED gate, so they keep DB-disabled tests here.
describe('characterService', () => {
  describe('DB disabled (no VITE_SUPABASE_URL)', () => {
    beforeEach(async () => {
      vi.resetModules();
      vi.stubEnv('VITE_SUPABASE_URL', '');
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
      vi.doMock('@/lib/supabase', () => ({
        supabase: { from: vi.fn() },
      }));
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('upsertRelic resolves without calling supabase', async () => {
      const { upsertRelic } = await import('@/services/honkai-star-rail/characterService');
      await expect(
        upsertRelic('db-id', 'head', { setId: '101', mainStat: 'HP', subStats: [] }),
      ).resolves.toBeUndefined();
    });

    it('deleteRelic resolves without calling supabase', async () => {
      const { deleteRelic } = await import('@/services/honkai-star-rail/characterService');
      await expect(deleteRelic('db-id', 'head')).resolves.toBeUndefined();
    });
  });

  describe('DB enabled (VITE_SUPABASE_URL set)', () => {
    let mockFrom: ReturnType<typeof vi.fn>;
    let mockRpc: ReturnType<typeof vi.fn>;
    let service: typeof import('@/services/honkai-star-rail/characterService');

    beforeEach(async () => {
      vi.resetModules();
      vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');

      mockFrom = vi.fn().mockReturnValue(createBuilder());
      mockRpc = vi.fn().mockResolvedValue({ data: null, error: null });

      vi.doMock('@/lib/supabase', () => ({
        supabase: { from: mockFrom, rpc: mockRpc },
      }));

      service = await import('@/services/honkai-star-rail/characterService');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('loadCharactersFromDB transforms DB rows into HsrTrackedCharacter objects', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron', // must match ALL_CHARACTERS
        level: 60,
        traces_attained: true,
        is_favorited: false,
        build_comments: '',
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(mockFrom).toHaveBeenCalledWith('hsr_tracked_characters');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('acheron');
      expect(result[0].dbId).toBe('db-uuid-1');
      expect(result[0].level).toBe(60);
      expect(result[0].tracesAttained).toBe(true);
      expect(result[0].isFavorited).toBe(false);
      expect(result[0].name).toBe('Acheron');
      expect(result[0].lightConeId).toBeNull();
      expect(result[0].lightConeLevel).toBe(1);
      expect(result[0].lightConeSuperimposition).toBe(1);
    });

    it('loadCharactersFromDB maps eidolon, defaulting to 0 in rows without it', async () => {
      const row = { id: 'db-uuid-1', character_id: 'acheron', level: 60 };
      mockFrom.mockReturnValue(createBuilder({ data: [{ ...row, eidolon: 2 }], error: null }));
      expect((await service.loadCharactersFromDB('user-1')).live[0].eidolon).toBe(2);

      mockFrom.mockReturnValue(createBuilder({ data: [row], error: null }));
      expect((await service.loadCharactersFromDB('user-1')).live[0].eidolon).toBe(0);
    });

    it('loadCharactersFromDB maps light cone columns', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        light_cone_id: '23024',
        light_cone_level: 80,
        light_cone_superimposition: 5,
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].lightConeId).toBe('23024');
      expect(result[0].lightConeLevel).toBe(80);
      expect(result[0].lightConeSuperimposition).toBe(5);
    });

    it('loadCharactersFromDB maps use_alt_portrait, defaulting to false when absent', async () => {
      const makeRow = (overrides: Record<string, unknown>) => ({
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
        ...overrides,
      });

      mockFrom.mockReturnValue(
        createBuilder({ data: [makeRow({ use_alt_portrait: true })], error: null }),
      );
      expect((await service.loadCharactersFromDB('user-1')).live[0].useAltPortrait).toBe(true);

      mockFrom.mockReturnValue(createBuilder({ data: [makeRow({})], error: null }));
      expect((await service.loadCharactersFromDB('user-1')).live[0].useAltPortrait).toBe(false);
    });

    it('loadCharactersFromDB maps equipped relics correctly', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        hsr_equipped_relics: [
          {
            id: 'relic-1',
            slot: 'head',
            set_id: '101',
            main_stat: 'HP',
            hsr_relic_substats: [{ stat_type: 'CRIT Rate' }],
          },
        ],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].relics.head).toEqual({
        setId: '101',
        mainStat: 'HP',
        subStats: ['CRIT Rate'],
      });
    });

    it("rosterQuery maps whole rows from the combined load like the select's own rows", async () => {
      // What the PostgREST select returns: only the selected columns.
      const selected = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        eidolon: 2,
        traces_attained: true,
        is_favorited: true,
        build_comments: 'Rush CRIT stats',
        relic_set_id: '101',
        planar_set_id: '301',
        light_cone_id: 'lc-1',
        light_cone_level: 80,
        light_cone_superimposition: 2,
        light_cone_preferences: ['lc-1'],
        use_alt_portrait: false,
        deleted_at: null,
        hsr_equipped_relics: [
          {
            id: 'relic-1',
            slot: 'head',
            set_id: '101',
            main_stat: 'HP',
            hsr_relic_substats: [{ stat_type: 'CRIT Rate' }, { stat_type: 'SPD' }],
          },
        ],
        hsr_build_preference_main_stats: [
          { id: 'pref-1', slot: 'body', stat: 'CRIT Rate', operator_to_next: null, order_index: 0 },
        ],
        hsr_build_preference_sub_stats: [
          { id: 'pref-3', stat: 'SPD', operator_to_next: null, order_index: 1 },
          { id: 'pref-2', stat: 'CRIT DMG', operator_to_next: '>', order_index: 0 },
        ],
      };
      // What load_game_rows returns: every column of every table, at each level.
      const whole = {
        ...selected,
        profile_id: 'user-1',
        hsr_equipped_relics: selected.hsr_equipped_relics.map((relic) => ({
          ...relic,
          tracked_character_id: selected.id,
          hsr_relic_substats: relic.hsr_relic_substats.map((sub, i) => ({
            ...sub,
            id: `sub-${i}`,
            relic_id: relic.id,
          })),
        })),
        hsr_build_preference_main_stats: selected.hsr_build_preference_main_stats.map((p) => ({
          ...p,
          tracked_character_id: selected.id,
        })),
        hsr_build_preference_sub_stats: selected.hsr_build_preference_sub_stats.map((p) => ({
          ...p,
          tracked_character_id: selected.id,
        })),
      };

      const fromSelect = service.rosterQuery.map([selected]);
      expect(fromSelect.live[0].relics.head?.subStats).toEqual(['CRIT Rate', 'SPD']);
      expect(fromSelect.live[0].buildPreferences.subStats.map((p) => p.stat)).toEqual([
        'CRIT DMG',
        'SPD',
      ]);
      expect(service.rosterQuery.map([whole])).toEqual(fromSelect);
    });

    it('loadCharactersFromDB maps build preferences and comments correctly', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: 'Rush CRIT stats',
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [
          { id: 'pref-1', slot: 'body', stat: 'CRIT Rate', operator_to_next: null, order_index: 0 },
        ],
        hsr_build_preference_sub_stats: [
          { id: 'pref-2', stat: 'CRIT DMG', operator_to_next: '>', order_index: 0 },
        ],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].buildPreferences.mainStats.body).toEqual([
        { stat: 'CRIT Rate', operator: null, orderIndex: 0 },
      ]);
      expect(result[0].buildPreferences.subStats).toEqual([
        { stat: 'CRIT DMG', operator: '>', orderIndex: 0 },
      ]);
      expect(result[0].buildPreferences.comments).toBe('Rush CRIT stats');
    });

    it('loadCharactersFromDB maps preferred relic and planar set ids', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        relic_set_id: '108',
        planar_set_id: '301',
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].buildPreferences.relicSetId).toBe('108');
      expect(result[0].buildPreferences.planarSetId).toBe('301');
    });

    it('loadCharactersFromDB maps light cone preferences', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        light_cone_preferences: ['23024', '21001'],
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].lightConePreferences).toEqual(['23024', '21001']);
    });

    it('loadCharactersFromDB defaults light cone preferences to [] when column is null', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        light_cone_preferences: null,
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].lightConePreferences).toEqual([]);
    });

    it('loadCharactersFromDB defaults set ids to null when absent', async () => {
      const dbRow = {
        id: 'db-uuid-1',
        character_id: 'acheron',
        level: 60,
        traces_attained: false,
        is_favorited: false,
        build_comments: '',
        hsr_equipped_relics: [],
        hsr_build_preference_main_stats: [],
        hsr_build_preference_sub_stats: [],
      };

      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const result = (await service.loadCharactersFromDB('user-1')).live;

      expect(result[0].buildPreferences.relicSetId).toBeNull();
      expect(result[0].buildPreferences.planarSetId).toBeNull();
    });

    it('insertCharacter inserts the entity FK column and configured defaults', async () => {
      const charBuilder = createBuilder({ data: { id: 'new-char-db-id' }, error: null });
      const profileBuilder = createBuilder({ data: null, error: null });

      mockFrom.mockImplementation((table: string) =>
        table === 'hsr_tracked_characters' ? charBuilder : profileBuilder,
      );

      const result = await service.insertCharacter('user-1', 'acheron');

      expect(charBuilder.insert).toHaveBeenCalledWith({
        profile_id: 'user-1',
        character_id: 'acheron',
        level: 1,
        eidolon: 0,
        traces_attained: false,
        use_alt_portrait: false,
        light_cone_id: null,
        light_cone_level: 1,
        light_cone_superimposition: 1,
      });
      expect(result).toBe('new-char-db-id');
    });

    it('updateCharacter maps a camelCase patch to snake_case columns', async () => {
      const builder = createBuilder({ data: null, error: null });
      mockFrom.mockReturnValue(builder);

      await service.updateCharacter('db-uuid-1', {
        level: 80,
        eidolon: 2,
        tracesAttained: true,
        isFavorited: true,
        lightConeId: '23024',
        lightConeLevel: 70,
        lightConeSuperimposition: 3,
        lightConePreferences: ['23024', '21001'],
        useAltPortrait: true,
      });

      expect(mockFrom).toHaveBeenCalledWith('hsr_tracked_characters');
      expect(builder.update).toHaveBeenCalledWith({
        level: 80,
        eidolon: 2,
        traces_attained: true,
        is_favorited: true,
        light_cone_id: '23024',
        light_cone_level: 70,
        light_cone_superimposition: 3,
        light_cone_preferences: ['23024', '21001'],
        use_alt_portrait: true,
      });
      expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
    });

    describe('upsertRelic', () => {
      it('upserts the relic row and replaces its substats in one upsert_equipment_slot RPC', async () => {
        await service.upsertRelic('db-uuid-1', 'head', {
          setId: '101',
          mainStat: 'HP',
          subStats: ['CRIT Rate', 'SPD'],
        });

        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('upsert_equipment_slot', {
          p_table: 'hsr_equipped_relics',
          p_row: {
            tracked_character_id: 'db-uuid-1',
            slot: 'head',
            set_id: '101',
            main_stat: 'HP',
          },
          p_conflict_columns: ['tracked_character_id', 'slot'],
          p_substat_table: 'hsr_relic_substats',
          p_substat_fk: 'relic_id',
          p_substats: [{ stat_type: 'CRIT Rate' }, { stat_type: 'SPD' }],
        });
        expect(mockFrom).not.toHaveBeenCalled();
      });

      it('sends an empty substat list when subStats is empty', async () => {
        await service.upsertRelic('db-uuid-1', 'head', {
          setId: '101',
          mainStat: 'HP',
          subStats: [],
        });

        expect(mockRpc.mock.calls[0][1].p_substats).toEqual([]);
      });

      it('throws when the RPC fails', async () => {
        mockRpc.mockResolvedValue({ data: null, error: { message: 'Upsert failed' } });

        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        await expect(
          service.upsertRelic('db-uuid-1', 'head', { setId: '101', mainStat: 'HP', subStats: [] }),
        ).rejects.toEqual({ message: 'Upsert failed' });
        spy.mockRestore();
      });
    });

    it('deleteRelic calls delete on hsr_equipped_relics with correct match', async () => {
      const builder = createBuilder({ data: null, error: null });
      mockFrom.mockReturnValue(builder);

      await service.deleteRelic('db-uuid-1', 'head');

      expect(mockFrom).toHaveBeenCalledWith('hsr_equipped_relics');
      expect(builder.delete).toHaveBeenCalled();
      expect(builder.match).toHaveBeenCalledWith({
        tracked_character_id: 'db-uuid-1',
        slot: 'head',
      });
    });

    describe('saveBuildPrefs', () => {
      const rpcPayload = () => mockRpc.mock.calls[0][1];

      it('replaces both preference tables and the parent columns in one replace_preference_rows RPC', async () => {
        await service.saveBuildPrefs('db-uuid-1', {
          mainStats: { body: [], feet: [], sphere: [], rope: [] },
          subStats: [],
          comments: 'My build notes',
        });

        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('replace_preference_rows', {
          p_parent_id: 'db-uuid-1',
          p_delete_from: [
            { table: 'hsr_build_preference_main_stats', fk_column: 'tracked_character_id' },
            { table: 'hsr_build_preference_sub_stats', fk_column: 'tracked_character_id' },
          ],
          p_parent_update: {
            table: 'hsr_tracked_characters',
            row: { build_comments: 'My build notes', relic_set_id: null, planar_set_id: null },
          },
          p_inserts: [],
        });
        expect(mockFrom).not.toHaveBeenCalled();
      });

      it('persists preferred relic and planar set ids on the parent row', async () => {
        await service.saveBuildPrefs('db-uuid-1', {
          mainStats: { body: [], feet: [], sphere: [], rope: [] },
          subStats: [],
          relicSetId: '108',
          planarSetId: '301',
          comments: '',
        });

        expect(rpcPayload().p_parent_update.row).toEqual({
          build_comments: '',
          relic_set_id: '108',
          planar_set_id: '301',
        });
      });

      it('inserts main stat prefs across slots when present', async () => {
        await service.saveBuildPrefs('db-uuid-1', {
          mainStats: {
            body: [{ stat: 'CRIT Rate', operator: null, orderIndex: 0 }],
            feet: [],
            sphere: [],
            rope: [{ stat: 'Energy Regen', operator: null, orderIndex: 0 }],
          },
          subStats: [],
        });

        expect(rpcPayload().p_inserts).toEqual([
          {
            table: 'hsr_build_preference_main_stats',
            rows: [
              expect.objectContaining({
                tracked_character_id: 'db-uuid-1',
                slot: 'body',
                stat: 'CRIT Rate',
                operator_to_next: null,
                order_index: 0,
              }),
              expect.objectContaining({
                tracked_character_id: 'db-uuid-1',
                slot: 'rope',
                stat: 'Energy Regen',
                operator_to_next: null,
                order_index: 0,
              }),
            ],
          },
        ]);
      });

      it('inserts sub stat prefs when present', async () => {
        await service.saveBuildPrefs('db-uuid-1', {
          mainStats: { body: [], feet: [], sphere: [], rope: [] },
          subStats: [{ stat: 'CRIT DMG', operator: '>', orderIndex: 0 }],
        });

        expect(rpcPayload().p_inserts).toEqual([
          {
            table: 'hsr_build_preference_sub_stats',
            rows: [
              expect.objectContaining({
                tracked_character_id: 'db-uuid-1',
                stat: 'CRIT DMG',
                operator_to_next: '>',
                order_index: 0,
              }),
            ],
          },
        ]);
      });
    });
  });
});
