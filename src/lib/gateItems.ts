import { getItemIconUrl } from '@/lib/imagekit';
import type { InlineIcon } from '@/types';

/**
 * An in-game item behind a roster's rare-item gate (P5X Everlasting Incense /
 * Venus Gem, ZZZ Hamster Cage Pass). Each game's table lives in
 * `src/pages/{game}/gateItems.ts`; the update scripts upload the icons to these
 * paths (scripts/lib/item-icons.mjs), kept in step by
 * scripts/lib/gate-items.contract.test.mjs.
 */
export interface GateItem {
  name: string;
  imageUrl: string;
}

/** CDN URL of a gate item's icon. */
export const gateItemIconUrl = (item: GateItem): string => getItemIconUrl(item.imageUrl);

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
