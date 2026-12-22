import { describe, it, expect, vi } from 'vitest';
import { GAMES } from '@/lib/games';
import gamesSource from '@/lib/games.ts?raw';

vi.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('brief sources', () => {
  it.each(GAMES.filter((g) => g.brief).map((game) => [game.id, game] as const))(
    '%s roster query maps to live entities only, never soft-deleted ones',
    async (_id, game) => {
      const source = await game.brief!();
      // No catalog entry matches these ids, so the rows map to nothing; a row
      // that did match would be split by deleted_at (rosterPersistence tests).
      expect(source.roster.map([])).toEqual([]);
      expect(Array.isArray(source.roster.map([{ deleted_at: '2026-01-01' }]))).toBe(true);
    },
    15_000,
  );

  it.each(GAMES.filter((g) => g.brief).map((game) => [game.id, game] as const))(
    '%s describes its roster and party queries for the combined load',
    async (_id, game) => {
      const source = await game.brief!();
      expect(source.roster.query.table).toMatch(/_tracked_/);
      expect(source.roster.query.order_desc).toBeUndefined();
      const parties = source.parties.query;
      expect(parties.order_desc).toBe('created_at');
      expect(parties.children).toEqual([
        { table: parties.table.replace(/_parties$/, '_party_members') },
      ]);
      expect(source.roster.key('user')).not.toBe(source.parties.key('user'));
    },
    15_000,
  );

  it.each(GAMES.filter((g) => g.brief).map((game) => [game.id, game] as const))(
    '%s exposes Load Cache readers and a prefetch',
    async (_id, game) => {
      const source = await game.brief!();
      expect(source.readCachedRoster('user')).toBeNull();
      expect(source.readCachedParties('user')).toBeNull();
      await expect(source.prefetch('user')).resolves.toBeUndefined();
    },
    15_000,
  );

  // The child tables each game's roster select embeds; `load_game_rows` joins
  // each by its foreign key (jonzone-supabase migration 20261222000000).
  const ROSTER_CHILDREN: Record<string, unknown> = {
    hsr: [
      { table: 'hsr_equipped_relics', children: [{ table: 'hsr_relic_substats' }] },
      { table: 'hsr_build_preference_main_stats' },
      { table: 'hsr_build_preference_sub_stats' },
    ],
    zzz: [
      { table: 'zzz_equipped_discs', children: [{ table: 'zzz_disc_substats' }] },
      { table: 'zzz_disc_preferences' },
    ],
    czn: [
      { table: 'czn_equipped_fragments', children: [{ table: 'czn_fragment_substats' }] },
      { table: 'czn_fragment_preferences' },
    ],
    p5x: [{ table: 'p5x_revelation_cards' }, { table: 'p5x_revelation_preferences' }],
    n2e: [
      { table: 'n2e_cartridge_preference_main_stats' },
      { table: 'n2e_cartridge_preference_sub_stats' },
    ],
    r1999: undefined,
    ae: undefined,
    sp: undefined,
  };

  it.each(GAMES.filter((g) => g.brief).map((game) => [game.id, game] as const))(
    '%s roster query embeds exactly its child tables',
    async (id, game) => {
      const source = await game.brief!();
      expect(id in ROSTER_CHILDREN).toBe(true);
      expect(source.roster.query.children).toEqual(ROSTER_CHILDREN[id]);
    },
    15_000,
  );

  it('the registry imports no game code statically', () => {
    // Game pages and brief sources load through import() thunks only, so the
    // eagerly loaded registry pulls in no catalog, service, or Priority config.
    const staticImports = gamesSource.match(/^import .* from '([^']+)';$/gm) ?? [];
    for (const line of staticImports) {
      expect(line).not.toMatch(/@\/(pages|services|data)\//);
    }
    expect(gamesSource).toMatch(/brief: \(\) => import\('@\/pages\//);
  });
});
