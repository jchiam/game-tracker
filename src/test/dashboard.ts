import { lazy } from 'react';
import type { Game } from '@/lib/games';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { levelGap, scoreGap, type PriorityEntity } from '@/utils/buildPriority';
import type { Party } from '@/types';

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

/** A roster-modality registry entry whose brief source is the given loaders. */
export function dashGame(
  id: string,
  name: string,
  source: Partial<BriefSource<DashUnit>> = {},
): Game {
  const full: BriefSource<DashUnit> = {
    config: dashConfig,
    loadRoster: async () => [],
    loadParties: async () => [],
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
