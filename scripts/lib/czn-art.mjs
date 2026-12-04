// Art rules for Chaos Zero Nightmare Combatants and Partners: which reupload
// flags force which asset, and how a square face crop is built and uploaded.
// Network and ImageKit access are injected, so the rules are testable without
// either.
//
// Every Combatant and Partner comes from the CZN Meta Decks catalog, so each
// has the game's 804×924 portrait and 124² face icon under its `charId`.
// Overlay seed entries bring their own `imageSource` and no face icon.

import { faceIconUrl } from './czn-metadecks.mjs';
import { buildFace, topSquareFace } from './czn-face-crop.mjs';

/**
 * Turns the parsed `--reupload-*` flags into the two combatant modes. A
 * portrait reupload redoes the faces cut from it; faces can be redone alone.
 */
export function combatantReuploadModes({ all = false, flags = {} }) {
  const portraits = all || !!flags.combatants;
  return { portraits, faces: portraits || !!flags['combatant-faces'] };
}

/**
 * Uploads one square face crop per unit through the injected `ensureAsset`.
 *
 * `units` are `{ id, name, sourceUrl, art? }` where `art` is
 * `{ charId, faceBox? }` for a Meta Decks portrait and absent for overlay art.
 * The portrait and face icon are downloaded, and the match run, only inside
 * the fetch closure — a face `ensureAsset` skips costs nothing.
 *
 * Returns `{ counts, iconFallbacks, missing }`.
 */
export async function seedFaces(
  units,
  {
    ensureAsset,
    download,
    facePath,
    labelFor = (unit) => `Face for ${unit.name}`,
    reupload = false,
    build = buildFace,
    topSquare = topSquareFace,
  },
) {
  const counts = { skipped: 0, uploaded: 0, failed: 0 };
  const iconFallbacks = [];
  const missing = [];

  for (const unit of units) {
    const { id, sourceUrl, art } = unit;
    if (!sourceUrl) {
      missing.push(id);
      continue;
    }
    const result = await ensureAsset({
      localPath: facePath(id),
      label: labelFor(unit),
      reupload,
      mimeType: 'image/webp',
      fetchBuffer: async () => {
        const portrait = await download(sourceUrl);
        // Overlay art has no face icon.
        if (!art) return topSquare(portrait);
        // The face is cut from the untrimmed portrait, so override boxes stay
        // in the source's 804×924 coordinates.
        const icon = art.faceBox ? null : await download(faceIconUrl(art.charId));
        const face = await build({ portrait, icon, box: art.faceBox });
        if (face.source === 'icon') iconFallbacks.push(id);
        return face.buffer;
      },
    });
    counts[result]++;
    if (result === 'failed') missing.push(id);
  }

  return { counts, iconFallbacks, missing };
}
