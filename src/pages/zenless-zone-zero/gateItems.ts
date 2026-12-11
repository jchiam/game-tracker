import type { GateItem } from '@/lib/gateItems';

/**
 * The in-game item behind ZZZ's rare-item gate: Agent combat skills stall at
 * the Lv. 11 cap until **Hamster Cage Passes** lift them to Lv. 12
 * ("Pass-gated"). The icon is uploaded by `scripts/update-zzz-data.mjs`
 * (table: scripts/lib/zzz-items.mjs) to this path.
 */
export const GATE_ITEMS = {
  hamsterCagePass: {
    name: 'Hamster Cage Pass',
    imageUrl: '/assets/zenless-zone-zero/items/hamster-cage-pass.webp',
  },
} as const satisfies Record<string, GateItem>;
