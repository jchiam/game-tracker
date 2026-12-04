// Seed rules for the Persona 5: The Phantom X persona overlay
// (scripts/seeds/p5x-personas.json): validation of the optional face `crop`
// box, the icon crop itself, and a guard against seeding a persona Prydwen
// already lists under a longer name.
import sharp from 'sharp';
import { validateOverlaySeed } from './pipeline.mjs';

const isCount = (v) => Number.isInteger(v) && v >= 0;

/**
 * Validates the persona overlay seed: the shared overlay rules
 * (validateOverlaySeed), plus an optional `crop` that must be
 * `{ left, top, size }` non-negative integers with `size > 0`. Throws naming
 * the seed and entry; returns the seed unchanged otherwise.
 */
export function validatePersonaSeed(seed, { label, required }) {
  validateOverlaySeed(seed, { label, required, rarities: [1, 2, 3, 4, 5] });
  for (const p of seed) {
    if (p.crop === undefined) continue;
    const { left, top, size } = p.crop ?? {};
    if (!isCount(left) || !isCount(top) || !isCount(size) || size === 0) {
      throw new Error(
        `${label} entry (${p.id}): crop must be { left, top, size } non-negative integers, size > 0`,
      );
    }
  }
  return seed;
}

/**
 * Renders a seed persona's icon: cuts the `crop` face box out of the source
 * art when given (Prydwen's persona icons are face close-ups; other sources
 * ship full-body art), then covers to 256² WebP.
 */
export async function renderPersonaIcon(buffer, crop) {
  let img = sharp(buffer);
  if (crop) {
    const { left, top, size } = crop;
    img = img.extract({ left, top, width: size, height: size });
  }
  return img.resize(256, 256, { fit: 'cover' }).webp().toBuffer();
}

/**
 * Seed entries whose id is a hyphen-segment prefix of a fetched id, or the
 * other way round (`kushinada` vs `kushinada-hime`): the seed probably
 * re-adds a persona Prydwen already lists under a fuller name. Returns
 * `[{ seedId, fetchedId }]`; exact matches are left to applyOverlay.
 */
export function findPrefixCollisions(fetchedIds, seedIds) {
  const isPrefix = (a, b) => b.startsWith(`${a}-`);
  const hits = [];
  for (const seedId of seedIds) {
    for (const fetchedId of fetchedIds) {
      if (isPrefix(seedId, fetchedId) || isPrefix(fetchedId, seedId)) {
        hits.push({ seedId, fetchedId });
      }
    }
  }
  return hits;
}
