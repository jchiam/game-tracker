// Unit tests for the P5X gate item icon step.
import { describe, it, expect, vi } from 'vitest';
import sharp from 'sharp';
import {
  GATE_ITEMS,
  ITEM_ICON_SIZE,
  itemIconPath,
  renderItemIcon,
  ensureGateItemIcons,
} from './p5x-items.mjs';
import { GATE_ITEMS as APP_ITEMS } from '@/pages/persona-5-phantom-x/gateItems';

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

describe('GATE_ITEMS', () => {
  it('declares both gate items under persona-5-phantom-x/items', () => {
    expect(GATE_ITEMS.map((i) => i.id)).toEqual(['everlasting-incense', 'venus-gem']);
    expect(itemIconPath('venus-gem')).toBe('/assets/persona-5-phantom-x/items/venus-gem.webp');
    for (const item of GATE_ITEMS) expect(item.source).toMatch(/^https:\/\/lufel\.net\/.+\.png$/);
  });
});

it('matches the asset paths and names the app references (gateItems.ts)', () => {
  expect(Object.values(APP_ITEMS).map((i) => [i.name, i.imageUrl])).toEqual(
    GATE_ITEMS.map((i) => [i.name, itemIconPath(i.id)]),
  );
});

describe('renderItemIcon', () => {
  it('pads a non-square source to a square WebP without stretching', async () => {
    const out = await renderItemIcon(await png(156, 163));
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual([
      'webp',
      ITEM_ICON_SIZE,
      ITEM_ICON_SIZE,
    ]);
    expect(meta.hasAlpha).toBe(true);
  });

  it('extracts the crop box before resizing', async () => {
    const extract = vi.spyOn(sharp.prototype, 'extract');
    const crop = GATE_ITEMS[0].crop;
    const out = await renderItemIcon(await png(322, 153), crop);
    expect(extract).toHaveBeenCalledWith(crop);
    extract.mockRestore();
    const meta = await sharp(out).metadata();
    expect([meta.width, meta.height]).toEqual([ITEM_ICON_SIZE, ITEM_ICON_SIZE]);
  });
});

describe('ensureGateItemIcons', () => {
  it('fetches both sources and uploads 128² icons', async () => {
    const outputs = {};
    const sizes = { 'skill_rose.png': [322, 153], 'mind_skill2.png': [156, 163] };
    const download = vi.fn(async (url) => png(...sizes[url.split('/').pop()]));
    const ensureAsset = fakeEnsureAsset(outputs);
    const res = await ensureGateItemIcons({ ensureAsset, download, reupload: true });

    expect(download.mock.calls.map(([u]) => u)).toEqual(GATE_ITEMS.map((i) => i.source));
    expect(ensureAsset.mock.calls.every(([a]) => a.reupload === true)).toBe(true);
    expect(res).toEqual({ uploaded: 2, failed: [] });
    for (const buf of Object.values(outputs)) {
      const meta = await sharp(buf).metadata();
      expect([meta.width, meta.height]).toEqual([ITEM_ICON_SIZE, ITEM_ICON_SIZE]);
    }
  });

  it('reports a failed fetch without throwing', async () => {
    const download = vi.fn(async (url) => {
      if (url.endsWith('mind_skill2.png')) throw new Error('HTTP 404');
      return png(322, 153);
    });
    const res = await ensureGateItemIcons({ ensureAsset: fakeEnsureAsset({}), download });
    expect(res).toEqual({ uploaded: 1, failed: ['venus-gem'] });
  });
});
