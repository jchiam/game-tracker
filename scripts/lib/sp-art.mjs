// Image preparation for the Silver Palace update script: the step between a
// downloaded source image and the webp uploaded to ImageKit.

import sharp from 'sharp';
import { parseReuploadFlags } from './pipeline.mjs';

/**
 * Which asset groups a run re-uploads, from the command line:
 * `--reupload-characters`, `--reupload-motives`, `--reupload-implement-sets`,
 * or `--reupload-all` for every group.
 */
export function reuploadModes(argv = process.argv.slice(2)) {
  const { flags } = parseReuploadFlags(['characters', 'motives', 'implement-sets'], argv);
  return {
    characters: flags.characters,
    motives: flags.motives,
    implementSets: flags['implement-sets'],
  };
}

/**
 * Returns the image as webp. With a `crop` (`{ left, top, width, height }` in
 * source pixels, from the seed) that box is cut first; a box reaching outside
 * the image throws, naming both sizes. An uncropped image that is already webp
 * is returned unchanged, so it is not encoded a second time.
 */
export async function toUploadWebp(raw, crop = null) {
  const { format, width, height } = await sharp(raw).metadata();
  if (!crop) return format === 'webp' ? raw : sharp(raw).webp().toBuffer();
  if (crop.left + crop.width > width || crop.top + crop.height > height) {
    throw new Error(
      `crop ${crop.width}×${crop.height} at ${crop.left},${crop.top} falls outside the ${width}×${height} image`,
    );
  }
  return sharp(raw).extract(crop).webp({ quality: 90 }).toBuffer();
}
