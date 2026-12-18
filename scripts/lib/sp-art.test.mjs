// Unit tests for the crop-and-convert step, on images built in memory.
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { reuploadModes, toUploadWebp } from './sp-art.mjs';

// A 60×120 image: red everywhere except a blue 20×30 box at (10, 40).
async function source(format) {
  const box = await sharp({
    create: { width: 20, height: 30, channels: 3, background: '#0000ff' },
  })
    .png()
    .toBuffer();
  const image = sharp({
    create: { width: 60, height: 120, channels: 3, background: '#ff0000' },
  }).composite([{ input: box, left: 10, top: 40 }]);
  return format === 'webp' ? image.webp({ lossless: true }).toBuffer() : image.png().toBuffer();
}

describe('toUploadWebp', () => {
  it('cuts the crop box and returns webp', async () => {
    const out = await toUploadWebp(await source('png'), {
      left: 10,
      top: 40,
      width: 20,
      height: 30,
    });
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 20, 30]);
    const { data } = await sharp(out).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
    expect(data[2]).toBeGreaterThan(200);
    expect(data[0]).toBeLessThan(50);
  });

  it('crops a webp source too', async () => {
    const out = await toUploadWebp(await source('webp'), {
      left: 0,
      top: 0,
      width: 30,
      height: 40,
    });
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 30, 40]);
  });

  it('converts an uncropped image that is not webp', async () => {
    const out = await toUploadWebp(await source('png'));
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 60, 120]);
  });

  it('returns an uncropped webp image unchanged', async () => {
    const raw = await source('webp');
    expect(await toUploadWebp(raw)).toBe(raw);
  });

  it('rejects a crop box that reaches outside the image', async () => {
    await expect(
      toUploadWebp(await source('png'), { left: 50, top: 0, width: 20, height: 30 }),
    ).rejects.toThrow('crop 20×30 at 50,0 falls outside the 60×120 image');
  });
});

describe('reuploadModes', () => {
  it('forces nothing without a flag', () => {
    expect(reuploadModes([])).toEqual({ characters: false, motives: false, implementSets: false });
  });

  it('forces only the Implement set icons with --reupload-implement-sets', () => {
    expect(reuploadModes(['--reupload-implement-sets'])).toEqual({
      characters: false,
      motives: false,
      implementSets: true,
    });
  });

  it('forces each group by its own flag', () => {
    expect(reuploadModes(['--reupload-characters'])).toMatchObject({
      characters: true,
      implementSets: false,
    });
    expect(reuploadModes(['--reupload-motives'])).toMatchObject({
      motives: true,
      implementSets: false,
    });
  });

  it('forces every group with --reupload-all', () => {
    expect(reuploadModes(['--reupload-all'])).toEqual({
      characters: true,
      motives: true,
      implementSets: true,
    });
  });
});
