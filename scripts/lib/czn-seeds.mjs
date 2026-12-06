// Seed rules shared by every Chaos Zero Nightmare seed. All overlay ids are
// minted from names (combatants, Partners, Memory Fragment sets); the art
// override seed keys on those ids; the id pins and the Partner hold-back list
// key on the game's character id (`charId`, from CZN Meta Decks).

/**
 * A minted-id seed entry's `id` must be exactly what the script mints from
 * the entry's name, or the entry could never hand off to the fetched one.
 * Throws on the first mismatch, naming the seed and entry; returns the seed
 * unchanged otherwise.
 */
export function assertMintedSeedIds(seed, { label, mint }) {
  for (const entry of seed) {
    const expected = mint(entry.name);
    if (entry.id !== expected) {
      throw new Error(
        `${label} entry ${entry.id}: id must be the kebab-case slug of its name ("${expected}")`,
      );
    }
  }
  return seed;
}

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isCharId = (value) => typeof value === 'string' && /^\d+$/.test(value);

/**
 * Validates an id-pin list — `[{ charId, id, name?, note? }]` — and returns
 * it as the `pinned` Map mintId takes (charId → catalog id). A pin keeps a
 * committed id when the source spells a name differently from the spelling the
 * id was first minted from. Throws naming the label on a malformed or
 * duplicate pin.
 */
export function buildIdPins(pins, { label }) {
  if (!Array.isArray(pins)) throw new Error(`${label}: must be a JSON array`);
  const pinned = new Map();
  const ids = new Set();
  for (const pin of pins) {
    if (!isCharId(pin?.charId)) throw new Error(`${label}: pin without a string-of-digits charId`);
    const { charId, id } = pin;
    if (typeof id !== 'string' || !KEBAB.test(id)) {
      throw new Error(`${label} pin ${charId}: id must be kebab-case`);
    }
    if (pinned.has(charId) || ids.has(id)) {
      throw new Error(`${label} pin ${charId} (${id}): duplicate charId or id`);
    }
    pinned.set(charId, id);
    ids.add(id);
  }
  return pinned;
}

/**
 * Validates the Partner hold-back list — `[{ charId, name, note? }]`, Partners
 * the source lists that the game has not released — and returns
 * `Map<charId, name>`. Throws naming the label on a malformed or duplicate entry.
 */
export function buildHolds(holds, { label }) {
  if (!Array.isArray(holds)) throw new Error(`${label}: must be a JSON array`);
  const held = new Map();
  for (const [index, hold] of holds.entries()) {
    const where = `${label}[${index}]`;
    if (!isCharId(hold?.charId)) throw new Error(`${where}: charId must be a string of digits`);
    if (typeof hold.name !== 'string' || !hold.name.trim()) {
      throw new Error(`${where} (${hold.charId}): name must be a non-empty string`);
    }
    if (held.has(hold.charId)) throw new Error(`${where}: duplicate charId ${hold.charId}`);
    held.set(hold.charId, hold.name.trim());
  }
  return held;
}

/**
 * Ids in the committed catalog that the regenerated one lacks. Tracked rows
 * key on these ids, so a non-empty result aborts the run unless removals are
 * explicitly allowed.
 */
export function missingIds(existing, next) {
  const kept = new Set(next.map((c) => c.id));
  return existing.map((c) => c.id).filter((id) => !kept.has(id));
}

/**
 * Reads each combatant's faction from the committed `combatants.ts` source text
 * and returns `Map<id, faction | null>`. The Meta Decks catalog carries no
 * combatant faction, so the update script keeps the committed value; a quoted
 * faction is unescaped, and an id with no faction field is absent from the map.
 */
export function parseCommittedFactions(content) {
  const factions = new Map();
  const regex = /id:\s*'([^']+)'[^}]*?faction:\s*(null|(['"])((?:\\.|(?!\3)[^\\])*)\3)/gs;
  let match;
  while ((match = regex.exec(content)) !== null) {
    factions.set(match[1], match[2] === 'null' ? null : match[4].replace(/\\(.)/g, '$1'));
  }
  return factions;
}

const isCount = (n) => Number.isInteger(n) && n >= 0;

/**
 * Validates the combatant art override seed (`{ combatants: [] }`, each entry
 * `{ id, face, note? }`) and returns `Map<id, { face }>`.
 *
 * `face` (`{ left, top, side }` in pixels of the untrimmed portrait, whose size
 * is passed as `portrait`) replaces the located face region. A malformed entry,
 * a duplicate id, or a box outside the portrait throws naming the seed and entry.
 */
export function validateArtOverrides(raw, { label, portrait }) {
  const entries = raw?.combatants;
  if (!Array.isArray(entries)) {
    throw new Error(`${label}: expected { "combatants": [] }`);
  }
  const overrides = new Map();
  for (const [index, entry] of entries.entries()) {
    const where = `${label} combatants[${index}]`;
    if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !entry.id) {
      throw new Error(`${where}: id must be a non-empty string`);
    }
    const { id, face } = entry;
    if (overrides.has(id)) throw new Error(`${where}: duplicate id "${id}"`);
    const ok =
      face &&
      typeof face === 'object' &&
      isCount(face.left) &&
      isCount(face.top) &&
      isCount(face.side) &&
      face.side > 0;
    if (!ok) {
      throw new Error(`${where} (${id}): face must be { left, top, side } in whole pixels`);
    }
    if (face.left + face.side > portrait.width || face.top + face.side > portrait.height) {
      throw new Error(
        `${where} (${id}): face box falls outside the ${portrait.width}×${portrait.height} portrait`,
      );
    }
    overrides.set(id, { face: { left: face.left, top: face.top, side: face.side } });
  }
  return overrides;
}
