// Shared gate item icon step — the in-game art for a roster's rare-item gates
// (P5X Everlasting Incense / Venus Gem, ZZZ Hamster Cage Pass, …). Each game
// declares only its table (scripts/lib/{game}-items.mjs: GAME + GATE_ITEMS of
// { id, name, source, crop? }); rendering, the asset path and the upload loop
// live here, on the shared ensureAsset skeleton. The app's matching tables are
// src/pages/{game}/gateItems.ts, kept in step by gate-items.contract.test.mjs.
import sharp from 'sharp';

/** Square side of every uploaded icon, in px. */
export const ITEM_ICON_SIZE = 128;

/** Local asset path of a game's item icon — the only place the path is built. */
export const itemIconPath = (game, id) => `/assets/${game}/items/${id}.webp`;

/** Crop (when given), then pad — never stretch — to a transparent square WebP. */
export async function renderItemIcon(buffer, crop) {
  let img = sharp(buffer);
  if (crop) img = img.extract(crop);
  return img
    .resize(ITEM_ICON_SIZE, ITEM_ICON_SIZE, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp()
    .toBuffer();
}

/**
 * Ensure a game's item icons are on ImageKit. A failure only warns (ensureAsset
 * logs it) and is returned in `failed`; it never throws, so the catalog run goes on.
 */
export async function ensureItemIcons({ game, items, ensureAsset, download, reupload = false }) {
  let uploaded = 0;
  const failed = [];
  for (const item of items) {
    const result = await ensureAsset({
      localPath: itemIconPath(game, item.id),
      label: `Icon for ${item.name}`,
      reupload,
      mimeType: 'image/webp',
      fetchBuffer: async () => renderItemIcon(await download(item.source), item.crop),
    });
    if (result === 'uploaded') uploaded++;
    if (result === 'failed') failed.push(item.id);
  }
  return { uploaded, failed };
}
