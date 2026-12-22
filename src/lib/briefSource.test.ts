import { describe, it, expect, vi } from 'vitest';
import { GAMES } from '@/lib/games';
import gamesSource from '@/lib/games.ts?raw';

// Every game's roster service is built by createRosterPersistence at import;
// swap its loader for one that returns a live and a removed entity, so each
// brief source can be checked without a database.
vi.mock('@/services/rosterPersistence', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rosterPersistence')>();
  return {
    ...actual,
    createRosterPersistence: (config: Parameters<typeof actual.createRosterPersistence>[0]) => ({
      ...actual.createRosterPersistence(config),
      load: async () => ({ live: [{ id: 'live' }], removed: [{ id: 'removed' }] }),
    }),
  };
});
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('brief sources', () => {
  it.each(GAMES.filter((g) => g.brief).map((game) => [game.id, game] as const))(
    '%s loads live entities only, never soft-deleted ones',
    async (_id, game) => {
      const source = await game.brief!();
      expect(await source.loadRoster('user')).toEqual([{ id: 'live' }]);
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
