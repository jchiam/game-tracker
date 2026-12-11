// Unit tests for the shared gate item icon step.
import { describe, it, expect, vi } from 'vitest';
import sharp from 'sharp';
import { ITEM_ICON_SIZE, itemIconPath, renderItemIcon, ensureItemIcons } from './item-icons.mjs';

const png = (width, height) =>
  sharp({
    create: { width, height, channels: 4, background: { r: 200, g: 160, b: 40, alpha: 1 } },
  })
    .png()
    .toBuffer();

// Minimal ensureAsset double mirroring the shared skeleton: catch → 'failed'.
const fakeEnsureAsset = (outputs) =>
  vi.fn(async ({ localPath, fetchBuffer }) => {
    try {
      outputs[localPath] = await fetchBuffer();
      return 'uploaded';
    } catch {
      return 'failed';
    }
  });

const ITEMS = [
  { id: 'wide-item', name: 'Wide Item', source: 'https://example.test/wide.png' },
  {
    id: 'cropped-item',
    name: 'Cropped Item',
    source: 'https://example.test/pair.png',
    crop: { left: 126, top: 4, width: 144, height: 144 },
  },
];

const metaOf = async (buf) => {
  const m = await sharp(buf).metadata();
  return [m.format, m.width, m.height];
};

it('builds the per-game items asset path', () => {
  expect(itemIconPath('zenless-zone-zero', 'hamster-cage-pass')).toBe(
    '/assets/zenless-zone-zero/items/hamster-cage-pass.webp',
  );
});

describe('renderItemIcon', () => {
  it('pads a non-square source to a square WebP without stretching', async () => {
    const out = await renderItemIcon(await png(156, 163));
    expect(await metaOf(out)).toEqual(['webp', ITEM_ICON_SIZE, ITEM_ICON_SIZE]);
    expect((await sharp(out).metadata()).hasAlpha).toBe(true);
  });

  it('extracts the crop box before resizing', async () => {
    const extract = vi.spyOn(sharp.prototype, 'extract');
    const out = await renderItemIcon(await png(322, 153), ITEMS[1].crop);
    expect(extract).toHaveBeenCalledWith(ITEMS[1].crop);
    extract.mockRestore();
    expect(await metaOf(out)).toEqual(['webp', ITEM_ICON_SIZE, ITEM_ICON_SIZE]);
  });
});

describe('ensureItemIcons', () => {
  it('fetches every source and uploads 128² icons under the game path', async () => {
    const outputs = {};
    const sizes = { 'wide.png': [156, 163], 'pair.png': [322, 153] };
    const download = vi.fn(async (url) => png(...sizes[url.split('/').pop()]));
    const ensureAsset = fakeEnsureAsset(outputs);
    const res = await ensureItemIcons({
      game: 'some-game',
      items: ITEMS,
      ensureAsset,
      download,
      reupload: true,
    });

    expect(download.mock.calls.map(([u]) => u)).toEqual(ITEMS.map((i) => i.source));
    expect(ensureAsset.mock.calls.every(([a]) => a.reupload === true)).toBe(true);
    expect(Object.keys(outputs)).toEqual(ITEMS.map((i) => itemIconPath('some-game', i.id)));
    expect(res).toEqual({ uploaded: 2, failed: [] });
    for (const buf of Object.values(outputs)) {
      expect(await metaOf(buf)).toEqual(['webp', ITEM_ICON_SIZE, ITEM_ICON_SIZE]);
    }
  });

  it('reports a failed fetch without throwing', async () => {
    const download = vi.fn(async (url) => {
      if (url.endsWith('pair.png')) throw new Error('HTTP 404');
      return png(156, 163);
    });
    const res = await ensureItemIcons({
      game: 'some-game',
      items: ITEMS,
      ensureAsset: fakeEnsureAsset({}),
      download,
    });
    expect(res).toEqual({ uploaded: 1, failed: ['cropped-item'] });
  });
});
