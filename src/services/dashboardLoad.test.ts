import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BriefSource } from '@/lib/briefSource';
import { PREFETCH_FRESH_MS } from '@/lib/loadCache';
import { dashGame, dashParty, dashUnit } from '@/test/dashboard';

const { mockRpc } = vi.hoisted(() => ({ mockRpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: mockRpc } }));

const USER = 'user-1';
const kafka = dashUnit('kafka');
const abyss = dashParty('Abyss', 'S', ['kafka']);
const ROWS = { hsr_units: [kafka], hsr_parties: [abyss], zzz_units: [], zzz_parties: [] };
const ok = (data: unknown = ROWS) => ({ data, error: null, status: 200 });
const noResponse = () => ({ data: null, error: { message: 'AbortError' }, status: 0 });
const serverError = () => ({ data: null, error: { message: 'boom' }, status: 500 });

async function setup() {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  const mod = await import('@/services/dashboardLoad');
  // The same module instance the service imported after the reset.
  const cache = await import('@/lib/loadCache');
  const sources: BriefSource[] = [
    await dashGame('hsr', 'HSR').brief!(),
    await dashGame('zzz', 'ZZZ').brief!(),
  ];
  return { ...mod, ...cache, sources };
}

describe('dashboardLoad', () => {
  beforeEach(() => {
    mockRpc.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('asks for every game in one RPC and returns each game its mapped rows', async () => {
    mockRpc.mockResolvedValue(ok());
    const t = await setup();
    const { loadDashboard, sources } = t;
    const loaded = await loadDashboard(USER, sources);
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith('load_game_rows', {
      p_queries: [
        { table: 'hsr_units' },
        { table: 'hsr_parties', order_desc: 'created_at' },
        { table: 'zzz_units' },
        { table: 'zzz_parties', order_desc: 'created_at' },
      ],
    });
    expect(loaded).toEqual([
      { entities: [kafka], parties: [abyss] },
      { entities: [], parties: [] },
    ]);
  });

  it('stores each query under its own Load Cache key, stamped with the request start', async () => {
    mockRpc.mockResolvedValue(ok());
    const t = await setup();
    const { loadDashboard, sources } = t;
    const before = Date.now();
    await loadDashboard(USER, sources);
    const entry = t.readEntry(sources[0].roster.key(USER));
    expect(entry?.rows).toEqual([kafka]);
    expect(entry!.at).toBeGreaterThanOrEqual(before);
    expect(t.readEntry(sources[0].parties.key(USER))?.rows).toEqual([abyss]);
    expect(t.readEntry(sources[1].roster.key(USER))?.rows).toEqual([]);
  });

  it('never stores rows for a user auth did not settle on', async () => {
    mockRpc.mockResolvedValue(ok());
    const t = await setup();
    const { loadDashboard, sources } = t;
    t.settleCache('someone-else');
    await loadDashboard(USER, sources);
    expect(t.readEntry(sources[0].roster.key(USER))).toBeNull();
  });

  it('stores nothing when the user signs out while the request runs', async () => {
    let resolve!: (v: unknown) => void;
    mockRpc.mockReturnValue(new Promise((r) => (resolve = r)));
    const t = await setup();
    const { loadDashboard, sources } = t;
    const load = loadDashboard(USER, sources);
    t.settleCache(null);
    resolve(ok());
    await load;
    expect(t.readEntry(sources[0].roster.key(USER))).toBeNull();
  });

  it('shares one request between overlapping loads and a prefetch', async () => {
    let resolve!: (v: unknown) => void;
    mockRpc.mockReturnValue(new Promise((r) => (resolve = r)));
    const { loadDashboard, prefetchDashboard, sources } = await setup();
    const warm = prefetchDashboard(USER, sources);
    const first = loadDashboard(USER, sources);
    const second = loadDashboard(USER, sources);
    resolve(ok());
    await warm;
    expect((await first)[0].entities).toEqual([kafka]);
    expect((await second)[0].entities).toEqual([kafka]);
    expect(mockRpc).toHaveBeenCalledTimes(1);
  });

  it('sends a new request once the previous load has finished', async () => {
    mockRpc.mockResolvedValue(ok());
    const { loadDashboard, sources } = await setup();
    await loadDashboard(USER, sources);
    await loadDashboard(USER, sources);
    expect(mockRpc).toHaveBeenCalledTimes(2);
  });

  describe('a load just after the boot warm-up finished', () => {
    it('reuses its rows instead of sending a second request', async () => {
      mockRpc.mockResolvedValue(ok());
      const { loadDashboard, prefetchDashboard, sources } = await setup();
      await prefetchDashboard(USER, sources, true);
      expect((await loadDashboard(USER, sources))[0].entities).toEqual([kafka]);
      expect((await loadDashboard(USER, sources))[0].parties).toEqual([abyss]);
      expect(mockRpc).toHaveBeenCalledTimes(1);
    });

    it('never reuses a hover or idle prefetch, which may predate a queued save', async () => {
      mockRpc.mockResolvedValue(ok());
      const { loadDashboard, prefetchDashboard, sources } = await setup();
      await prefetchDashboard(USER, sources);
      await loadDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('sends a new request once the reuse window has passed', async () => {
      mockRpc.mockResolvedValue(ok());
      const { loadDashboard, prefetchDashboard, sources, REUSE_MS } = await setup();
      const now = vi.spyOn(Date, 'now');
      now.mockReturnValue(1_800_000_000_000);
      await prefetchDashboard(USER, sources, true);
      now.mockReturnValue(1_800_000_000_000 + REUSE_MS);
      await loadDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(2);
      now.mockRestore();
    });

    it('sends a new request when an entry was rewritten since, as after a saved edit', async () => {
      mockRpc.mockResolvedValue(ok());
      const t = await setup();
      const { loadDashboard, prefetchDashboard, sources } = t;
      await prefetchDashboard(USER, sources, true);
      t.writeEntry(sources[0].roster.key(USER), [], Date.now() + 1);
      await loadDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('sends a new request for another set of games', async () => {
      mockRpc.mockResolvedValue(ok());
      const { loadDashboard, prefetchDashboard, sources } = await setup();
      await prefetchDashboard(USER, sources, true);
      await loadDashboard(USER, [sources[0]]);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('forgets the rows when auth settles on someone else or signed out', async () => {
      mockRpc.mockResolvedValue(ok());
      const t = await setup();
      const { loadDashboard, prefetchDashboard, sources } = t;
      await prefetchDashboard(USER, sources, true);
      const at = t.readEntry(sources[0].roster.key(USER))!.at;
      t.settleCache('user-2');
      t.settleCache(USER);
      // Put the entries back exactly as the warm-up left them, so only the
      // dropped memory can explain the second request.
      for (const s of sources) {
        t.writeEntry(s.roster.key(USER), [], at);
        t.writeEntry(s.parties.key(USER), [], at);
      }
      await loadDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('never reuses a failed warm-up', async () => {
      mockRpc.mockResolvedValueOnce(serverError()).mockResolvedValueOnce(ok());
      const { loadDashboard, prefetchDashboard, sources } = await setup();
      await prefetchDashboard(USER, sources, true);
      expect((await loadDashboard(USER, sources))[0].entities).toEqual([kafka]);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });
  });

  it('rejects when the response lacks a table, storing nothing', async () => {
    mockRpc.mockResolvedValue(ok({ hsr_units: [kafka], hsr_parties: [abyss], zzz_units: [] }));
    const t = await setup();
    const { loadDashboard, sources } = t;
    await expect(loadDashboard(USER, sources)).rejects.toThrow(/zzz_parties/);
    expect(t.readEntry(sources[0].roster.key(USER))).toBeNull();
  });

  describe('retry', () => {
    it('sends the request once more after no server response', async () => {
      mockRpc.mockResolvedValueOnce(noResponse()).mockResolvedValueOnce(ok());
      const t = await setup();
      const { loadDashboard, sources } = t;
      expect((await loadDashboard(USER, sources))[0].entities).toEqual([kafka]);
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('rejects after two attempts with no server response, without a third', async () => {
      mockRpc.mockResolvedValue(noResponse());
      const t = await setup();
      const { loadDashboard, sources } = t;
      await expect(loadDashboard(USER, sources)).rejects.toMatchObject({ message: 'AbortError' });
      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it('does not retry an error the server answered with', async () => {
      mockRpc.mockResolvedValue(serverError());
      const t = await setup();
      const { loadDashboard, sources } = t;
      await expect(loadDashboard(USER, sources)).rejects.toMatchObject({ message: 'boom' });
      expect(mockRpc).toHaveBeenCalledTimes(1);
    });
  });

  describe('prefetchDashboard', () => {
    it('warms every entry with one request', async () => {
      mockRpc.mockResolvedValue(ok());
      const t = await setup();
      const { prefetchDashboard, sources } = t;
      await prefetchDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(1);
      expect(t.readEntry(sources[1].parties.key(USER))?.rows).toEqual([]);
    });

    it('sends nothing when every entry is recent', async () => {
      const t = await setup();
      const { prefetchDashboard, sources } = t;
      for (const s of sources) {
        t.writeEntry(s.roster.key(USER), [], Date.now() - 10_000);
        t.writeEntry(s.parties.key(USER), [], Date.now() - 10_000);
      }
      await prefetchDashboard(USER, sources);
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it('sends one request for all games when a single entry is old', async () => {
      mockRpc.mockResolvedValue(ok());
      const t = await setup();
      const { prefetchDashboard, sources } = t;
      t.writeEntry(sources[0].roster.key(USER), [], Date.now() - 10_000);
      t.writeEntry(sources[0].parties.key(USER), [], Date.now() - 10_000);
      t.writeEntry(sources[1].roster.key(USER), [], Date.now() - 10_000);
      t.writeEntry(sources[1].parties.key(USER), [], Date.now() - PREFETCH_FRESH_MS - 1);
      await prefetchDashboard(USER, sources);
      expect(mockRpc).toHaveBeenCalledTimes(1);
      expect(mockRpc.mock.calls[0][1].p_queries).toHaveLength(4);
    });

    it('stays silent and leaves entries unchanged when the request fails', async () => {
      mockRpc.mockResolvedValue(serverError());
      const t = await setup();
      const { prefetchDashboard, sources } = t;
      t.writeEntry(sources[0].roster.key(USER), [kafka], 5_000_000_000_000);
      await expect(prefetchDashboard(USER, sources)).resolves.toBeUndefined();
      expect(t.readEntry(sources[0].roster.key(USER))?.rows).toEqual([kafka]);
    });
  });

  it('requests nothing and returns empty games when the database is disabled', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', '');
    const { loadDashboard, prefetchDashboard } = await import('@/services/dashboardLoad');
    const sources = [await dashGame('hsr', 'HSR').brief!()];
    expect(await loadDashboard(USER, sources)).toEqual([{ entities: [], parties: [] }]);
    await prefetchDashboard(USER, sources);
    expect(mockRpc).not.toHaveBeenCalled();
  });
});
