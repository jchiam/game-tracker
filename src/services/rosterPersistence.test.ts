import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createBuilder } from '@/test/mocks/supabase';

interface TestBase {
  id: string;
  name: string;
}

interface TestTracked extends TestBase {
  dbId?: string;
  isFavorited: boolean;
  level: number;
}

interface TestPatch {
  level?: number;
  isFavorited?: boolean;
}

const CATALOG: TestBase[] = [
  { id: 'alpha', name: 'Alpha' },
  { id: 'beta', name: 'Beta' },
];

interface TestMember {
  entityId: string;
  slotIndex: number;
}

interface TestParty {
  id: string;
  profileId: string;
  name: string;
  notes: string | null;
  tier?: string | null;
  isFavorited?: boolean;
  members: TestMember[];
  createdAt: string;
}

function partyConfig() {
  return {
    partiesTable: 'test_parties',
    membersTable: 'test_party_members',
    defaultName: 'New Party',
    memberFromRow: (row: any): TestMember => ({
      entityId: row.entity_id,
      slotIndex: row.slot_index,
    }),
    memberToRow: (member: TestMember) => ({
      entity_id: member.entityId,
      slot_index: member.slotIndex,
    }),
  };
}

function baseConfig() {
  return {
    table: 'test_tracked_entities',
    entityIdColumn: 'entity_id',
    catalog: CATALOG,
    columns: { level: 'level', isFavorited: 'is_favorited' },
    insertDefaults: { level: 1 },
    select: 'id, entity_id, level, is_favorited',
    fromRow: (row: any, base: TestBase): TestTracked => ({
      ...base,
      dbId: row.id,
      isFavorited: !!row.is_favorited,
      level: row.level,
    }),
  };
}

describe('rosterPersistence', () => {
  describe('DB disabled (no VITE_SUPABASE_URL)', () => {
    beforeEach(() => {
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

    it('readCached returns null and refresh/prefetch resolve without calling supabase', async () => {
      const mod = await import('@/services/rosterPersistence');
      const { supabase } = await import('@/lib/supabase');
      const mockFrom = supabase.from as ReturnType<typeof vi.fn>;
      const service = mod.createRosterPersistence<TestBase, TestTracked, TestPatch>(baseConfig());
      expect(service.readCached('user-1')).toBeNull();
      await service.refreshCache('user-1');
      await service.prefetch('user-1');
      const parties = mod.createPartyPersistence<TestParty, TestMember>(partyConfig());
      expect(parties.readCachedParties('user-1')).toBeNull();
      await parties.refreshPartiesCache('user-1');
      await parties.prefetchParties('user-1');
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it('load returns an empty roster', async () => {
      const { createRosterPersistence } = await import('@/services/rosterPersistence');
      const svc = createRosterPersistence<TestBase, TestTracked, TestPatch>(baseConfig());
      expect(await svc.load('user-1')).toEqual({ live: [], removed: [] });
    });

    it('insert returns null', async () => {
      const { createRosterPersistence } = await import('@/services/rosterPersistence');
      const svc = createRosterPersistence<TestBase, TestTracked, TestPatch>(baseConfig());
      expect(await svc.insert('user-1', 'alpha')).toBeNull();
    });

    it('remove and restore resolve without calling supabase', async () => {
      const { createRosterPersistence } = await import('@/services/rosterPersistence');
      const svc = createRosterPersistence<TestBase, TestTracked, TestPatch>(baseConfig());
      await expect(svc.remove('db-id')).resolves.toBeUndefined();
      await expect(svc.restore('db-id')).resolves.toBeUndefined();
    });

    it('update resolves without calling supabase', async () => {
      const { createRosterPersistence } = await import('@/services/rosterPersistence');
      const svc = createRosterPersistence<TestBase, TestTracked, TestPatch>(baseConfig());
      await expect(svc.update('db-id', { level: 10 })).resolves.toBeUndefined();
    });

    it('savePreferenceRows resolves without calling supabase', async () => {
      const { savePreferenceRows } = await import('@/services/rosterPersistence');
      await expect(
        savePreferenceRows({
          dbId: 'db-id',
          deleteFrom: [{ table: 'test_prefs', fkColumn: 'tracked_id' }],
          inserts: [{ table: 'test_prefs', rows: [{ stat: 'ATK' }] }],
        }),
      ).resolves.toBeUndefined();
    });

    it('party functions return their disabled defaults', async () => {
      const { createPartyPersistence } = await import('@/services/rosterPersistence');
      const svc = createPartyPersistence<TestParty, TestMember>(partyConfig());
      expect(await svc.loadParties('user-1')).toEqual([]);
      expect(await svc.saveParty('user-1', { name: 'Team', members: [] })).toEqual({
        partyId: null,
      });
      expect(await svc.deleteParty('party-1')).toBe(false);
      expect(await svc.toggleFavoriteParty('party-1', true)).toBe(false);
    });
  });

  describe('DB enabled (VITE_SUPABASE_URL set)', () => {
    let mockFrom: ReturnType<typeof vi.fn>;
    let mockRpc: ReturnType<typeof vi.fn>;
    let mod: typeof import('@/services/rosterPersistence');

    beforeEach(async () => {
      vi.resetModules();
      vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');

      mockFrom = vi.fn().mockReturnValue(createBuilder());
      mockRpc = vi.fn().mockResolvedValue({ data: null, error: null });

      vi.doMock('@/lib/supabase', () => ({
        supabase: { from: mockFrom, rpc: mockRpc },
      }));

      mod = await import('@/services/rosterPersistence');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    function makeService(extras?: {
      selectFragment: string;
      mapRow: (row: any, tracked: TestTracked) => TestTracked;
    }) {
      return mod.createRosterPersistence<TestBase, TestTracked, TestPatch>({
        ...baseConfig(),
        extras,
      });
    }

    it('load queries the configured table filtered by profile_id', async () => {
      const builder = createBuilder({ data: [], error: null });
      mockFrom.mockReturnValue(builder);

      await makeService().load('user-1');

      expect(mockFrom).toHaveBeenCalledWith('test_tracked_entities');
      expect(builder.select).toHaveBeenCalledWith('id, entity_id, level, is_favorited, deleted_at');
      expect(builder.eq).toHaveBeenCalledWith('profile_id', 'user-1');
    });

    it('load returns an empty roster when data is null', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: null }));
      expect(await makeService().load('user-1')).toEqual({ live: [], removed: [] });
    });

    it('load splits removed rows from live ones, building both the same way', async () => {
      const rows = [
        { id: 'db-1', entity_id: 'alpha', level: 42, is_favorited: true, deleted_at: null },
        {
          id: 'db-2',
          entity_id: 'beta',
          level: 7,
          is_favorited: false,
          deleted_at: '2026-12-19T00:00:00Z',
        },
      ];
      mockFrom.mockReturnValue(createBuilder({ data: rows, error: null }));

      const { live, removed } = await makeService().load('user-1');

      expect(live.map((e) => e.id)).toEqual(['alpha']);
      expect(removed).toEqual([
        { id: 'beta', name: 'Beta', dbId: 'db-2', isFavorited: false, level: 7 },
      ]);
    });

    it('load merges rows with the catalog via fromRow', async () => {
      const dbRow = { id: 'db-uuid-1', entity_id: 'alpha', level: 42, is_favorited: true };
      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      const { live: result } = await makeService().load('user-1');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'alpha',
        name: 'Alpha',
        dbId: 'db-uuid-1',
        isFavorited: true,
        level: 42,
      });
    });

    it('load drops rows without a catalog match', async () => {
      const dbRow = { id: 'db-uuid-1', entity_id: 'unknown', level: 1, is_favorited: false };
      mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

      expect((await makeService().load('user-1')).live).toHaveLength(0);
    });

    it('load throws on DB error', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'DB error' } }));
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await expect(makeService().load('user-1')).rejects.toEqual({ message: 'DB error' });
      spy.mockRestore();
    });

    it('load appends the extras select fragment and applies mapRow', async () => {
      const builder = createBuilder({
        data: [
          {
            id: 'db-uuid-1',
            entity_id: 'alpha',
            level: 5,
            is_favorited: false,
            test_extra_rows: [{ value: 7 }],
          },
        ],
        error: null,
      });
      mockFrom.mockReturnValue(builder);

      const mapRow = vi.fn((row: any, tracked: TestTracked) => ({
        ...tracked,
        level: tracked.level + row.test_extra_rows.length,
      }));

      const { live: result } = await makeService({
        selectFragment: 'test_extra_rows ( value )',
        mapRow,
      }).load('user-1');

      expect(builder.select).toHaveBeenCalledWith(
        'id, entity_id, level, is_favorited, deleted_at, test_extra_rows ( value )',
      );
      expect(mapRow).toHaveBeenCalledTimes(1);
      expect(result[0].level).toBe(6);
    });

    it('insert writes the defaults in a single call and returns the new id', async () => {
      const entityBuilder = createBuilder({ data: { id: 'new-db-id' }, error: null });
      mockFrom.mockReturnValue(entityBuilder);

      const result = await makeService().insert('user-1', 'alpha');

      // The profile row is provisioned by the auth trigger, never touched here.
      expect(mockFrom).toHaveBeenCalledTimes(1);
      expect(mockFrom).not.toHaveBeenCalledWith('user_profiles');
      expect(entityBuilder.insert).toHaveBeenCalledWith({
        profile_id: 'user-1',
        entity_id: 'alpha',
        level: 1,
      });
      expect(result).toBe('new-db-id');
    });

    it('insert throws on DB error', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'Insert failed' } }));
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await expect(makeService().insert('user-1', 'alpha')).rejects.toEqual({
        message: 'Insert failed',
      });
      spy.mockRestore();
    });

    it('remove soft-deletes by dbId: sets deleted_at, deletes nothing', async () => {
      const builder = createBuilder({ data: null, error: null });
      mockFrom.mockReturnValue(builder);

      await makeService().remove('db-uuid-1');

      expect(mockFrom).toHaveBeenCalledWith('test_tracked_entities');
      expect(builder.delete).not.toHaveBeenCalled();
      expect(builder.update).toHaveBeenCalledWith({ deleted_at: expect.any(String) });
      expect(Number.isNaN(Date.parse(builder.update.mock.calls[0][0].deleted_at))).toBe(false);
      expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
    });

    it('restore clears deleted_at by dbId', async () => {
      const builder = createBuilder({ data: null, error: null });
      mockFrom.mockReturnValue(builder);

      await makeService().restore('db-uuid-1');

      expect(builder.update).toHaveBeenCalledWith({ deleted_at: null });
      expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
    });

    it('restore throws on DB error', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'Restore failed' } }));
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await expect(makeService().restore('db-uuid-1')).rejects.toEqual({
        message: 'Restore failed',
      });
      spy.mockRestore();
    });

    it('remove throws on DB error', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'Delete failed' } }));
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await expect(makeService().remove('db-uuid-1')).rejects.toEqual({
        message: 'Delete failed',
      });
      spy.mockRestore();
    });

    it('update maps camelCase patch keys through the column map', async () => {
      const builder = createBuilder({ data: null, error: null });
      mockFrom.mockReturnValue(builder);

      await makeService().update('db-uuid-1', { level: 10, isFavorited: true });

      expect(builder.update).toHaveBeenCalledWith({ level: 10, is_favorited: true });
      expect(builder.eq).toHaveBeenCalledWith('id', 'db-uuid-1');
    });

    it('update throws on DB error', async () => {
      mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'Update failed' } }));
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      await expect(makeService().update('db-uuid-1', { level: 10 })).rejects.toEqual({
        message: 'Update failed',
      });
      spy.mockRestore();
    });

    describe('savePreferenceRows', () => {
      it('sends deletes, parent update, and non-empty inserts as one replace_preference_rows RPC', async () => {
        await mod.savePreferenceRows({
          dbId: 'db-uuid-1',
          deleteFrom: [
            { table: 'test_pref_main', fkColumn: 'tracked_id' },
            { table: 'test_pref_sub', fkColumn: 'tracked_id' },
          ],
          parentUpdate: { table: 'test_parent', row: { comments: 'note' } },
          inserts: [
            { table: 'test_pref_main', rows: [{ stat: 'ATK', order_index: 0 }] },
            { table: 'test_pref_sub', rows: [] },
          ],
        });

        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('replace_preference_rows', {
          p_parent_id: 'db-uuid-1',
          p_delete_from: [
            { table: 'test_pref_main', fk_column: 'tracked_id' },
            { table: 'test_pref_sub', fk_column: 'tracked_id' },
          ],
          p_parent_update: { table: 'test_parent', row: { comments: 'note' } },
          p_inserts: [{ table: 'test_pref_main', rows: [{ stat: 'ATK', order_index: 0 }] }],
        });
        expect(mockFrom).not.toHaveBeenCalled();
      });

      it('sends a null parent update and no inserts when none are given', async () => {
        await mod.savePreferenceRows({
          dbId: 'db-uuid-1',
          deleteFrom: [{ table: 'test_pref_main', fkColumn: 'tracked_id' }],
          inserts: [{ table: 'test_pref_main', rows: [] }],
        });

        expect(mockRpc).toHaveBeenCalledWith('replace_preference_rows', {
          p_parent_id: 'db-uuid-1',
          p_delete_from: [{ table: 'test_pref_main', fk_column: 'tracked_id' }],
          p_parent_update: null,
          p_inserts: [],
        });
      });

      it('throws on RPC error', async () => {
        mockRpc.mockResolvedValue({ data: null, error: { message: 'RPC failed' } });

        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        await expect(
          mod.savePreferenceRows({
            dbId: 'db-uuid-1',
            deleteFrom: [],
            inserts: [{ table: 'test_pref_main', rows: [{ stat: 'ATK' }] }],
          }),
        ).rejects.toEqual({ message: 'RPC failed' });
        spy.mockRestore();
      });
    });

    describe('preference-chain codec (chainToRows / rowsToChain)', () => {
      it('round-trips a chain preserving stats and operators in order', () => {
        const chain = [
          { stat: 'attack-pct', operator: '>' as const, orderIndex: 0 },
          { stat: 'crit-rate', operator: '>=' as const, orderIndex: 1 },
          { stat: 'speed', operator: null, orderIndex: 2 },
        ];
        const rows = mod.chainToRows(chain, { dbId: 'db-1', fkColumn: 'tracked_id' });
        const back = mod.rowsToChain(rows);
        expect(back.map((p: any) => [p.stat, p.operator])).toEqual([
          ['attack-pct', '>'],
          ['crit-rate', '>='],
          ['speed', null],
        ]);
      });

      it('re-derives order_index 0..n-1 from array position, ignoring stale orderIndex', () => {
        // Mid-chain delete then add in the shared chain editor produces gaps and
        // duplicates (here: 0, 2, 2). Written rows must follow array order.
        const degenerate = [
          { stat: 'a', operator: '>' as const, orderIndex: 0 },
          { stat: 'c', operator: '>' as const, orderIndex: 2 },
          { stat: 'd', operator: null, orderIndex: 2 },
        ];
        const rows = mod.chainToRows(degenerate, { dbId: 'db-1', fkColumn: 'tracked_id' });
        expect(rows.map((r: any) => [r.stat, r.order_index])).toEqual([
          ['a', 0],
          ['c', 1],
          ['d', 2],
        ]);
      });

      it('stamps fkColumn and extra static columns on every row', () => {
        const chain = [
          { stat: 'a', operator: '>' as const, orderIndex: 0 },
          { stat: 'b', operator: null, orderIndex: 1 },
        ];
        const rows = mod.chainToRows(chain, {
          dbId: 'db-9',
          fkColumn: 'thief_row_id',
          extra: { category: 'moon_main' },
        });
        for (const r of rows) {
          expect(r.thief_row_id).toBe('db-9');
          expect(r.category).toBe('moon_main');
        }
        expect(rows[0].operator_to_next).toBe('>');
        expect(rows[1].operator_to_next).toBeNull();
      });

      it('rowsToChain sorts arbitrary row order by order_index without mutating input', () => {
        const raw = [
          { stat: 'c', operator_to_next: null, order_index: 2 },
          { stat: 'a', operator_to_next: '>', order_index: 0 },
          { stat: 'b', operator_to_next: '>=', order_index: 1 },
        ];
        const chain = mod.rowsToChain(raw);
        expect(chain.map((p: any) => p.stat)).toEqual(['a', 'b', 'c']);
        // Input order untouched (sort works on a copy).
        expect(raw[0].stat).toBe('c');
      });
    });

    describe('Load Cache', () => {
      const ROW = {
        id: 'row-1',
        entity_id: 'alpha',
        level: 5,
        is_favorited: false,
        deleted_at: null,
      };

      it('load stores the raw rows; readCached maps them like a fresh load', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        const service = makeService();
        expect(service.readCached('user-1')).toBeNull();

        const fresh = await service.load('user-1');
        const cached = service.readCached('user-1');

        expect(cached?.data).toEqual(fresh);
        expect(typeof cached?.at).toBe('number');
        expect(service.readCached('user-2')).toBeNull();
      });

      it('combined handle: same key, mapping and embeds as load', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        const service = mod.createRosterPersistence<TestBase, TestTracked, TestPatch>({
          ...baseConfig(),
          extras: {
            selectFragment: 'test_gear ( id, slot, test_gear_stats ( stat ) ), test_prefs ( id )',
            mapRow: (_row: any, tracked: TestTracked) => tracked,
          },
        });
        const fresh = await service.load('user-1');
        const { combined } = service;

        expect(combined.query).toEqual({
          table: 'test_tracked_entities',
          children: [
            { table: 'test_gear', children: [{ table: 'test_gear_stats' }] },
            { table: 'test_prefs' },
          ],
        });
        // Rows a combined load stores under the handle's key read back like a fresh load,
        // extra columns (the RPC returns whole rows) included.
        const cache = await import('@/lib/loadCache');
        cache.clearAll();
        cache.storeRows(
          combined.key('user-1'),
          [{ ...ROW, profile_id: 'user-1' }],
          Date.now(),
          cache.cacheEpoch(),
        );
        expect(service.readCached('user-1')?.data).toEqual(fresh);
        expect(combined.map([ROW, { ...ROW, id: 'row-2', deleted_at: '2026-01-01' }])).toEqual({
          live: fresh.live,
          removed: [{ ...fresh.live[0], dbId: 'row-2' }],
        });
      });

      it('readCached merges with the current catalog, not the one at caching time', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        await makeService().load('user-1');

        const renamed = mod.createRosterPersistence<TestBase, TestTracked, TestPatch>({
          ...baseConfig(),
          catalog: [{ id: 'alpha', name: 'Alpha Prime' }],
        });
        expect(renamed.readCached('user-1')?.data.live[0].name).toBe('Alpha Prime');
      });

      it('a changed select never reads the old entry', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        await makeService().load('user-1');

        const reshaped = mod.createRosterPersistence<TestBase, TestTracked, TestPatch>({
          ...baseConfig(),
          select: 'id, entity_id, level, is_favorited, notes',
        });
        expect(reshaped.readCached('user-1')).toBeNull();
      });

      it('a failed load stores nothing', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'down' } }));
        const service = makeService();
        await expect(service.load('user-1')).rejects.toBeTruthy();
        expect(service.readCached('user-1')).toBeNull();
      });

      it('overlapping loads share one request', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        const service = makeService();
        await Promise.all([service.load('user-1'), service.load('user-1')]);
        expect(mockFrom).toHaveBeenCalledTimes(1);
      });

      it('refreshCache updates the stored rows and never throws', async () => {
        const service = makeService();
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        await service.refreshCache('user-1');
        expect(service.readCached('user-1')?.data.live[0].level).toBe(5);

        mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'down' } }));
        await expect(service.refreshCache('user-1')).resolves.toBeUndefined();
        expect(service.readCached('user-1')?.data.live[0].level).toBe(5);
      });

      it('prefetch skips a recent copy', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: [ROW], error: null }));
        const service = makeService();
        await service.prefetch('user-1');
        await service.prefetch('user-1');
        expect(mockFrom).toHaveBeenCalledTimes(1);
      });

      it('party loads cache, read back mapped, and refresh and prefetch never throw', async () => {
        const partyRow = {
          id: 'p1',
          profile_id: 'user-1',
          name: 'Team',
          notes: null,
          created_at: '2026-01-01',
          test_party_members: [
            { entity_id: 'beta', slot_index: 1 },
            { entity_id: 'alpha', slot_index: 0 },
          ],
        };
        mockFrom.mockReturnValue(createBuilder({ data: [partyRow], error: null }));
        const service = mod.createPartyPersistence<TestParty, TestMember>(partyConfig());
        expect(service.readCachedParties('user-1')).toBeNull();

        const fresh = await service.loadParties('user-1');
        expect(service.readCachedParties('user-1')?.data).toEqual(fresh);
        expect(fresh[0].members.map((m) => m.entityId)).toEqual(['alpha', 'beta']);

        mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'down' } }));
        await expect(service.refreshPartiesCache('user-1')).resolves.toBeUndefined();
        await expect(service.prefetchParties('user-2')).resolves.toBeUndefined();
        expect(service.readCachedParties('user-1')?.data).toEqual(fresh);
      });
    });

    describe('createPartyPersistence', () => {
      function makePartyService(extras?: {
        extraSelect: string;
        extraFromRow: (row: any) => Partial<TestParty>;
        extraToRow: (party: Partial<TestParty>) => Record<string, unknown>;
      }) {
        return mod.createPartyPersistence<TestParty, TestMember>({
          ...partyConfig(),
          ...extras,
        });
      }

      it('loadParties queries with the members join ordered by created_at desc', async () => {
        const builder = createBuilder({ data: [], error: null });
        mockFrom.mockReturnValue(builder);

        await makePartyService().loadParties('user-1');

        expect(mockFrom).toHaveBeenCalledWith('test_parties');
        expect(builder.select).toHaveBeenCalledWith(
          'id, profile_id, name, notes, created_at, test_party_members ( * )',
        );
        expect(builder.eq).toHaveBeenCalledWith('profile_id', 'user-1');
        expect(builder.order).toHaveBeenCalledWith('created_at', { ascending: false });
      });

      it('combined handle: members embed, newest first, same key and mapping as loadParties', async () => {
        const dbRow = {
          id: 'party-1',
          profile_id: 'user-1',
          name: 'Alpha',
          notes: null,
          created_at: '2026-01-01',
          test_party_members: [
            { entity_id: 'b', slot_index: 1 },
            { entity_id: 'a', slot_index: 0 },
          ],
        };
        mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));
        const service = makePartyService();
        const fresh = await service.loadParties('user-1');

        expect(service.combined.query).toEqual({
          table: 'test_parties',
          order_desc: 'created_at',
          children: [{ table: 'test_party_members' }],
        });
        expect(service.combined.map([dbRow])).toEqual(fresh);
        const cache = await import('@/lib/loadCache');
        expect(cache.readEntry(service.combined.key('user-1'))?.rows).toEqual([dbRow]);
      });

      it('loadParties maps rows and sorts members by slot_index', async () => {
        const dbRow = {
          id: 'party-1',
          profile_id: 'user-1',
          name: 'Team',
          notes: 'Notes',
          created_at: '2024-01-01T00:00:00Z',
          test_party_members: [
            { entity_id: 'beta', slot_index: 1 },
            { entity_id: 'alpha', slot_index: 0 },
          ],
        };
        mockFrom.mockReturnValue(createBuilder({ data: [dbRow], error: null }));

        const result = await makePartyService().loadParties('user-1');

        expect(result).toEqual([
          {
            id: 'party-1',
            profileId: 'user-1',
            name: 'Team',
            notes: 'Notes',
            createdAt: '2024-01-01T00:00:00Z',
            members: [
              { entityId: 'alpha', slotIndex: 0 },
              { entityId: 'beta', slotIndex: 1 },
            ],
          },
        ]);
      });

      it('loadParties appends the extras select and merges extraFromRow', async () => {
        const builder = createBuilder({
          data: [
            {
              id: 'party-1',
              profile_id: 'user-1',
              name: 'Team',
              notes: null,
              tier: 'S',
              is_favorited: 1,
              created_at: '2024-01-01T00:00:00Z',
              test_party_members: [],
            },
          ],
          error: null,
        });
        mockFrom.mockReturnValue(builder);

        const result = await makePartyService({
          extraSelect: 'tier, is_favorited',
          extraFromRow: (row) => ({ tier: row.tier, isFavorited: !!row.is_favorited }),
          extraToRow: () => ({}),
        }).loadParties('user-1');

        expect(builder.select).toHaveBeenCalledWith(
          'id, profile_id, name, notes, created_at, tier, is_favorited, test_party_members ( * )',
        );
        expect(result[0].tier).toBe('S');
        expect(result[0].isFavorited).toBe(true);
      });

      it('loadParties throws on DB error', async () => {
        mockFrom.mockReturnValue(createBuilder({ data: null, error: { message: 'DB error' } }));
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        await expect(makePartyService().loadParties('user-1')).rejects.toEqual({
          message: 'DB error',
        });
        spy.mockRestore();
      });

      it('saveParty creates a party through one save_party RPC and returns the id', async () => {
        mockRpc.mockResolvedValue({ data: 'new-party-id', error: null });

        const result = await makePartyService().saveParty('user-1', {
          name: 'Team',
          notes: 'Notes',
          members: [{ entityId: 'alpha', slotIndex: 0 }],
        });

        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('save_party', {
          p_parties_table: 'test_parties',
          p_members_table: 'test_party_members',
          p_profile_id: 'user-1',
          p_party_id: null,
          p_party_row: { name: 'Team', notes: 'Notes' },
          p_members: [{ entity_id: 'alpha', slot_index: 0 }],
        });
        expect(mockFrom).not.toHaveBeenCalled();
        expect(result).toEqual({ partyId: 'new-party-id' });
      });

      it('saveParty defaults name and notes on create', async () => {
        mockRpc.mockResolvedValue({ data: 'new-party-id', error: null });

        await makePartyService().saveParty('user-1', { members: [] });

        expect(mockRpc.mock.calls[0][1].p_party_row).toEqual({ name: 'New Party', notes: null });
        expect(mockRpc.mock.calls[0][1].p_members).toEqual([]);
      });

      it('saveParty spreads extraToRow into the party row', async () => {
        mockRpc.mockResolvedValue({ data: 'new-party-id', error: null });

        await makePartyService({
          extraSelect: 'tier, is_favorited',
          extraFromRow: () => ({}),
          extraToRow: (party) => ({ tier: party.tier ?? null }),
        }).saveParty('user-1', { name: 'Team', tier: 'S', members: [] });

        expect(mockRpc.mock.calls[0][1].p_party_row).toEqual(
          expect.objectContaining({ tier: 'S' }),
        );
      });

      it('saveParty passes the existing id and mapped members on update', async () => {
        mockRpc.mockResolvedValue({ data: 'existing-id', error: null });

        const result = await makePartyService().saveParty('user-1', {
          id: 'existing-id',
          name: 'Renamed',
          notes: null,
          members: [{ entityId: 'beta', slotIndex: 1 }],
        });

        expect(mockRpc).toHaveBeenCalledWith('save_party', {
          p_parties_table: 'test_parties',
          p_members_table: 'test_party_members',
          p_profile_id: 'user-1',
          p_party_id: 'existing-id',
          p_party_row: { name: 'Renamed', notes: null },
          p_members: [{ entity_id: 'beta', slot_index: 1 }],
        });
        expect(result).toEqual({ partyId: 'existing-id' });
      });

      it('saveParty resolves a null partyId (no rejection) on RPC error', async () => {
        mockRpc.mockResolvedValue({ data: null, error: { message: 'Save failed' } });
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const result = await makePartyService().saveParty('user-1', { name: 'T', members: [] });
        expect(result).toEqual({ partyId: null });
        spy.mockRestore();
      });

      it('saveParty resolves a null partyId when the RPC returns no id', async () => {
        mockRpc.mockResolvedValue({ data: null, error: null });
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const result = await makePartyService().saveParty('user-1', {
          id: 'existing-id',
          name: 'T',
          members: [],
        });
        expect(result).toEqual({ partyId: null });
        spy.mockRestore();
      });

      it('deleteParty deletes by id and returns false on error', async () => {
        const okBuilder = createBuilder({ data: null, error: null });
        mockFrom.mockReturnValue(okBuilder);
        expect(await makePartyService().deleteParty('party-1')).toBe(true);
        expect(mockFrom).toHaveBeenCalledWith('test_parties');
        expect(okBuilder.delete).toHaveBeenCalled();
        expect(okBuilder.eq).toHaveBeenCalledWith('id', 'party-1');

        mockFrom.mockReturnValue(
          createBuilder({ data: null, error: { message: 'Delete failed' } }),
        );
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(await makePartyService().deleteParty('party-1')).toBe(false);
        spy.mockRestore();
      });

      it('toggleFavoriteParty updates is_favorited and returns false on error', async () => {
        const okBuilder = createBuilder({ data: null, error: null });
        mockFrom.mockReturnValue(okBuilder);
        expect(await makePartyService().toggleFavoriteParty('party-1', true)).toBe(true);
        expect(okBuilder.update).toHaveBeenCalledWith({ is_favorited: true });
        expect(okBuilder.eq).toHaveBeenCalledWith('id', 'party-1');

        mockFrom.mockReturnValue(
          createBuilder({ data: null, error: { message: 'Update failed' } }),
        );
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(await makePartyService().toggleFavoriteParty('party-1', false)).toBe(false);
        spy.mockRestore();
      });
    });
  });
});
