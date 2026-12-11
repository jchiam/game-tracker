import type { GateItem } from '@/lib/gateItems';

/**
 * The in-game items behind P5X's two rare-item gates. Skills stall at Lv8
 * until **Everlasting Incense** (drawn as a golden rose, hence "Rose-gated");
 * Inner Mindscape stalls on the **Venus Gem**. The icons are uploaded by
 * `scripts/update-p5x-data.mjs` (table: scripts/lib/p5x-items.mjs) to these paths.
 */
export const GATE_ITEMS = {
  everlastingIncense: {
    name: 'Everlasting Incense',
    imageUrl: '/assets/persona-5-phantom-x/items/everlasting-incense.webp',
  },
  venusGem: {
    name: 'Venus Gem',
    imageUrl: '/assets/persona-5-phantom-x/items/venus-gem.webp',
  },
} as const satisfies Record<string, GateItem>;
