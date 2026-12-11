import { getP5xItemIconUrl } from '@/lib/imagekit';
import type { InlineIcon } from '@/types';

/**
 * The in-game items behind P5X's two rare-item gates. Skills stall at Lv8
 * until **Everlasting Incense** (drawn as a golden rose, hence "Rose-gated");
 * Inner Mindscape stalls on the **Venus Gem**. The icons are uploaded by
 * `scripts/update-p5x-data.mjs` (scripts/lib/p5x-items.mjs) to these paths.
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
} as const;

export type GateItem = (typeof GATE_ITEMS)[keyof typeof GATE_ITEMS];

/** CDN URL of a gate item's icon. */
export const gateItemIconUrl = (item: GateItem): string => getP5xItemIconUrl(item.imageUrl);

/** Icon that names its item — for text that does not ("Gated"). */
export const namedGateIcon = (item: GateItem): InlineIcon => ({
  src: gateItemIconUrl(item),
  alt: item.name,
});

/** Decorative icon — for text that already names the gate. */
export const decorativeGateIcon = (item: GateItem): InlineIcon => ({
  src: gateItemIconUrl(item),
  alt: '',
});
