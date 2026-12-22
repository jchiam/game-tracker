import { lazy } from 'react';
import type { Game } from '@/lib/games';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { levelGap, scoreGap, type PriorityEntity } from '@/utils/buildPriority';
import type { Party } from '@/types';
import { cacheKey } from '@/lib/loadCache';
import type { DashboardLoader, LoadedGame } from '@/services/dashboardLoad';

/** Minimal tracked entity for Grind Dashboard tests and stories. */
export interface DashUnit extends PriorityEntity {
  level: number;
  score: number;
}

export const dashConfig: PriorityViewConfig<DashUnit> = {
  rules: [levelGap('level', 'Lv', (u) => u.level, 80), scoreGap('gear', 'Gear', (u) => u.score)],
  resolveImage: (u) => `/face/${u.id}.webp`,
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};

export const dashUnit = (id: string, over: Partial<DashUnit> = {}): DashUnit => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  isFavorited: false,
  level: 80,
  score: 95,
  ...over,
});

export const dashParty = (name: string, tier: string | null, ids: string[]): Party => ({
  id: name,
  profileId: 'p',
  name,
  notes: null,
  tier,
  members: ids.map((entityId, slotIndex) => ({ entityId, slotIndex })),
  createdAt: '',
});

/** A roster-modality registry entry with a stub brief source (override any part). */
export function dashGame(
  id: string,
  name: string,
  source: Partial<BriefSource<DashUnit>> = {},
): Game {
  const full: BriefSource<DashUnit> = {
    config: dashConfig,
    roster: {
      query: { table: `${id}_units` },
      key: (u) => cacheKey(u, `${id}_units`, '*'),
      map: (rows) => rows,
    },
    parties: {
      query: { table: `${id}_parties`, order_desc: 'created_at' },
      key: (u) => cacheKey(u, `${id}_parties`, '*'),
      map: (rows) => rows,
    },
    readCachedRoster: () => null,
    readCachedParties: () => null,
    prefetch: async () => {},
    ...source,
  };
  return {
    id,
    name,
    path: `/${id}`,
    developer: 'Dev',
    description: '',
    icon: `/assets/icons/${id}.webp`,
    color: '#ffffff',
    coverImage: '',
    bgClass: `bg-${id}-sel`,
    modality: 'roster',
    Page: lazy(async () => ({ default: () => null })),
    brief: async () => full as unknown as BriefSource,
  };
}

/**
 * A combined load that answers from fixture rows keyed by game id (the id
 * given to `dashGame`); a game with no fixture loads empty.
 */
export function dashLoader(data: Record<string, Partial<LoadedGame>> = {}): DashboardLoader {
  return async (_userId, sources) =>
    sources.map((source) => {
      const rows = data[source.roster.query.table.replace(/_units$/, '')];
      return { entities: rows?.entities ?? [], parties: rows?.parties ?? [] };
    });
}
