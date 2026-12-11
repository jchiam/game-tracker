// P5X gate item icons — the in-game art for the roster's two rare-item gates
// (skills: Everlasting Incense, drawn as a golden rose; Mindscape: Venus Gem).
// Sourced from Lufelnet's material calculator images (PNG downloads only — no
// Lufelnet JavaScript is ever evaluated) and uploaded to ImageKit through the
// shared ensureAsset skeleton. The app references the same asset paths from
// src/pages/persona-5-phantom-x/gateItems.ts.
import sharp from 'sharp';

const LUFEL_ITEM_IMG = 'https://lufel.net/apps/material-calc/img';

/** Square side of every uploaded icon, in px. */
export const ITEM_ICON_SIZE = 128;

export const GATE_ITEMS = [
  {
    id: 'everlasting-incense',
    name: 'Everlasting Incense',
    source: `${LUFEL_ITEM_IMG}/skill_rose.png`,
    // The source (322×153) is two roses on one stem; keep the right-hand bloom.
    crop: { left: 126, top: 4, width: 144, height: 144 },
  },
  {
    id: 'venus-gem',
    name: 'Venus Gem',
    source: `${LUFEL_ITEM_IMG}/mind_skill2.png`,
  },
];

export const itemIconPath = (id) => `/assets/persona-5-phantom-x/items/${id}.webp`;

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
 * Ensure both gate item icons are on ImageKit. A failure only warns (ensureAsset
 * logs it) and is returned in `failed`; it never throws, so the catalog run goes on.
 */
export async function ensureGateItemIcons({ ensureAsset, download, reupload = false }) {
  let uploaded = 0;
  const failed = [];
  for (const item of GATE_ITEMS) {
    const result = await ensureAsset({
      localPath: itemIconPath(item.id),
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
