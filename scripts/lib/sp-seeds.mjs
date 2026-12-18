// Seed rules for the Silver Palace catalogs. All three catalogs are curated, not
// fetched: scripts/seeds/sp-characters.json, scripts/seeds/sp-motives.json and
// scripts/seeds/sp-implement-sets.json are the source of truth, and
// scripts/update-sp-data.mjs generates src/data/silver-palace/ from them.
//
// A character entry: `id`, `name`, `rarity` (4 or 5), `attribute`, `identity`,
// `combatStyle` (string or null), `imageSource` (https URL or null), and
// optionally `crop`, `variants` and `note`.
// A Motive entry: `id`, `name`, `rarity` (3, 4 or 5), `identity`,
// `imageSource`, and optionally `crop` and `note`.
// An Implement set entry: `id`, `name`, `shortName`, `pieces` (`{ head, neck,
// secondary, accessory }`, each a piece name), `imageSource`, and optionally
// `crop` and `note`. Sets have no rarity.
//
// `id` is a hand-assigned kebab-case slug, unique within its catalog and frozen
// once committed: tracked rows key on it. `crop` is `{ left, top, width,
// height }` in pixels of the source image. `variants` gives a character two or
// more alternative portraits, each `{ id, label, imageSource, crop? }`.
//
// Every function here is pure. A validator throws on the first problem, naming
// the seed and the entry.

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTTPS_URL = /^https:\/\/\S+$/;

export const CHARACTER_RARITIES = [4, 5];
export const MOTIVE_RARITIES = [3, 4, 5];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isCount = (n) => Number.isInteger(n) && n >= 0;

function validateCrop(crop, where) {
  const ok =
    isPlainObject(crop) &&
    isCount(crop.left) &&
    isCount(crop.top) &&
    isCount(crop.width) &&
    isCount(crop.height) &&
    crop.width > 0 &&
    crop.height > 0;
  if (!ok) {
    throw new Error(`${where}: crop must be { left, top, width, height } in whole pixels`);
  }
  return { left: crop.left, top: crop.top, width: crop.width, height: crop.height };
}

const optionalCrop = (crop, where) =>
  crop === undefined || crop === null ? null : validateCrop(crop, where);

function validateVariants(variants, where) {
  if (!Array.isArray(variants) || variants.length < 2) {
    throw new Error(`${where}: variants must list at least two variants`);
  }
  const ids = new Set();
  return variants.map((variant, index) => {
    const at = `${where} variants[${index}]`;
    if (!isPlainObject(variant)) throw new Error(`${at}: variant must be an object`);
    const { id, label, imageSource, crop } = variant;
    if (typeof id !== 'string' || !KEBAB.test(id)) {
      throw new Error(`${at}: id must be a kebab-case slug`);
    }
    if (ids.has(id)) throw new Error(`${at} (${id}): duplicate variant id`);
    ids.add(id);
    if (!isText(label)) throw new Error(`${at} (${id}): label must be a non-empty string`);
    if (typeof imageSource !== 'string' || !HTTPS_URL.test(imageSource)) {
      throw new Error(`${at} (${id}): imageSource must be an https URL`);
    }
    return { id, label: label.trim(), imageSource, crop: optionalCrop(crop, `${at} (${id})`) };
  });
}

// The rules every seed shares. `extra(entry, where)` returns the fields only one
// catalog has. `rarities` is null for a catalog without rarity (Implement sets);
// its entries then carry no `rarity`.
function validateSeed(seed, { label, required, rarities, extra }) {
  if (!Array.isArray(seed)) throw new Error(`${label}: seed must be a JSON array`);
  const ids = new Set();
  return seed.map((entry, index) => {
    const where = `${label} entry ${index}${isText(entry?.id) ? ` (${entry.id})` : ''}`;
    if (!isPlainObject(entry)) throw new Error(`${where}: entry must be an object`);
    for (const key of required) {
      if (!isText(entry[key])) throw new Error(`${where}: missing required field "${key}"`);
    }
    if (!KEBAB.test(entry.id)) throw new Error(`${where}: id must be a kebab-case slug`);
    if (ids.has(entry.id)) throw new Error(`${where}: duplicate id`);
    ids.add(entry.id);
    if (rarities !== null && !rarities.includes(entry.rarity)) {
      throw new Error(`${where}: rarity must be ${rarities.join(' or ')}`);
    }
    if (
      !('imageSource' in entry) ||
      (entry.imageSource !== null &&
        (typeof entry.imageSource !== 'string' || !HTTPS_URL.test(entry.imageSource)))
    ) {
      throw new Error(`${where}: imageSource must be an https URL or null`);
    }
    return {
      id: entry.id,
      name: entry.name.trim(),
      ...(rarities === null ? {} : { rarity: entry.rarity }),
      ...extra(entry, where),
      imageSource: entry.imageSource,
      crop: optionalCrop(entry.crop, where),
    };
  });
}

/**
 * Validates the character seed and returns its entries normalised to
 * `{ id, name, rarity, attribute, identity, combatStyle, imageSource, crop,
 * variants }` (`crop` and `variants` are null when absent; `note` is dropped).
 */
export function validateCharacterSeed(seed, { label }) {
  return validateSeed(seed, {
    label,
    required: ['id', 'name', 'attribute', 'identity'],
    rarities: CHARACTER_RARITIES,
    extra: (entry, where) => {
      if (entry.combatStyle !== null && !isText(entry.combatStyle)) {
        throw new Error(`${where}: combatStyle must be a non-empty string or null`);
      }
      return {
        attribute: entry.attribute.trim(),
        identity: entry.identity.trim(),
        combatStyle: entry.combatStyle === null ? null : entry.combatStyle.trim(),
        variants:
          entry.variants === undefined || entry.variants === null
            ? null
            : validateVariants(entry.variants, where),
      };
    },
  });
}

/**
 * Validates the Motive seed and returns its entries normalised to
 * `{ id, name, rarity, identity, imageSource, crop }`.
 */
export function validateMotiveSeed(seed, { label }) {
  return validateSeed(seed, {
    label,
    required: ['id', 'name', 'identity'],
    rarities: MOTIVE_RARITIES,
    extra: (entry) => ({ identity: entry.identity.trim() }),
  });
}

/** The four Implement slots, in slot order: the keys of a set's `pieces`. */
export const IMPLEMENT_SLOTS = ['head', 'neck', 'secondary', 'accessory'];

function validatePieces(pieces, where) {
  const ok =
    isPlainObject(pieces) &&
    Object.keys(pieces).length === IMPLEMENT_SLOTS.length &&
    IMPLEMENT_SLOTS.every((slot) => isText(pieces[slot]));
  if (!ok) {
    throw new Error(
      `${where}: pieces must hold exactly ${IMPLEMENT_SLOTS.join(', ')}, each a non-empty name`,
    );
  }
  return Object.fromEntries(IMPLEMENT_SLOTS.map((slot) => [slot, pieces[slot].trim()]));
}

/**
 * Validates the Implement set seed and returns its entries normalised to
 * `{ id, name, shortName, pieces, imageSource, crop }`. Sets have no rarity.
 */
export function validateImplementSetSeed(seed, { label }) {
  return validateSeed(seed, {
    label,
    required: ['id', 'name', 'shortName'],
    rarities: null,
    extra: (entry, where) => {
      if (!('pieces' in entry)) throw new Error(`${where}: missing required field "pieces"`);
      return { shortName: entry.shortName.trim(), pieces: validatePieces(entry.pieces, where) };
    },
  });
}

/** Ids in the committed catalog that the seed no longer has. */
export function missingIds(existing, next) {
  const kept = new Set(next.map((entry) => entry.id));
  return existing.map((entry) => entry.id).filter((id) => !kept.has(id));
}

/**
 * The removal guard. Tracked rows key on catalog ids, so a committed id the
 * seed lacks aborts the run unless removals are explicitly allowed. `kind`
 * names the catalog in the message and `label` the seed to fix.
 */
export function assertNoRemovals({ kind, label, existing, next, allowRemovals = false }) {
  const missing = missingIds(existing, next);
  if (missing.length > 0 && !allowRemovals) {
    throw new Error(
      `${kind} ids would be removed: ${missing.join(', ')}. Tracked rows key on these ids. ` +
        `Restore them in ${label}, or re-run with --allow-removals if the removal is deliberate.`,
    );
  }
  return missing;
}

/** Catalog order: highest rarity first, then by name, then by id for equal names. */
export function byRarityThenName(a, b) {
  if (a.rarity !== b.rarity) return b.rarity - a.rarity;
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

/**
 * Maps validated character entries to catalog entries in catalog order.
 * `paths.character(id)` and `paths.variant(id, variantId)` give the asset paths.
 */
export function toCatalogCharacters(entries, paths) {
  return entries
    .map(({ imageSource: _imageSource, crop: _crop, variants, ...character }) => ({
      ...character,
      imageUrl: paths.character(character.id),
      variants:
        variants === null
          ? null
          : variants.map(({ id, label }) => ({
              id,
              label,
              imageUrl: paths.variant(character.id, id),
            })),
    }))
    .sort(byRarityThenName);
}

/** Maps validated Motive entries to catalog entries in catalog order. */
export function toCatalogMotives(entries, paths) {
  return entries
    .map(({ imageSource: _imageSource, crop: _crop, ...motive }) => ({
      ...motive,
      imageUrl: paths.motive(motive.id),
    }))
    .sort(byRarityThenName);
}

/** Catalog order for Implement sets, which have no rarity: by name, then by id. */
export function byName(a, b) {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

/** Maps validated Implement set entries to catalog entries in catalog order. */
export function toCatalogImplementSets(entries, paths) {
  return entries
    .map(({ imageSource: _imageSource, crop: _crop, ...set }) => ({
      ...set,
      imageUrl: paths.implementSet(set.id),
    }))
    .sort(byName);
}

/**
 * The images a run seeds for the characters, as
 * `[{ id, localPath, label, imageSource, crop }]`: each character's portrait,
 * then each of its variants.
 */
export function characterAssets(entries, paths) {
  return entries.flatMap((character) => [
    {
      id: character.id,
      localPath: paths.character(character.id),
      label: `Portrait for ${character.name}`,
      imageSource: character.imageSource,
      crop: character.crop,
    },
    ...(character.variants ?? []).map((variant) => ({
      id: `${character.id}--${variant.id}`,
      localPath: paths.variant(character.id, variant.id),
      label: `Portrait for ${character.name} (${variant.label})`,
      imageSource: variant.imageSource,
      crop: variant.crop,
    })),
  ]);
}

/** The images a run seeds for the Motives, in the same shape. */
export function motiveAssets(entries, paths) {
  return entries.map((motive) => ({
    id: motive.id,
    localPath: paths.motive(motive.id),
    label: `Art for Motive ${motive.name} (${motive.id})`,
    imageSource: motive.imageSource,
    crop: motive.crop,
  }));
}

/** The icons a run seeds for the Implement sets, in the same shape. */
export function implementSetAssets(entries, paths) {
  return entries.map((set) => ({
    id: set.id,
    localPath: paths.implementSet(set.id),
    label: `Icon for Implement set ${set.name} (${set.id})`,
    imageSource: set.imageSource,
    crop: set.crop,
  }));
}
