// CZN Meta Decks (cznmetadecks.com) is the Chaos Zero Nightmare list, taxonomy,
// and art source for Combatants and Partners. It publishes the game's own data
// as hashed JSON catalogs on its CDN, keyed by the game's character id
// (`charId`), plus the game's 804×924 transparent portraits and 124² face icons
// under the same id.
//
// It replaced Game8 in December 2026. Game8 sits behind an AWS WAF bot
// challenge that GitHub-hosted runners never pass, so the weekly workflow
// could not run. Meta Decks answers the runner.
//
// The catalog URLs are hashed per site build, so they are read off the
// characters page on every run. Everything in this module is a pure function
// over the fetched text / JSON.

import { mintId, slugify } from './pipeline.mjs';

export const METADECKS_ORIGIN = 'https://cznmetadecks.com';
export const METADECKS_CDN = 'https://cdn.czndecksmeta.com';
export const METADECKS_CHARACTERS_PAGE = `${METADECKS_ORIGIN}/characters`;

/** Size of every Meta Decks portrait — override face boxes are stated in these pixels. */
export const METADECKS_PORTRAIT_SIZE = { width: 804, height: 924 };

const CATALOG_URL =
  /cdn\.czndecksmeta\.com\/catalog\/[\w/.-]*?(combatants|partners)\.[0-9a-f]+\.json/g;

/**
 * Finds the hashed combatants and partners catalog URLs in the characters page
 * HTML. The English catalog wins when the page names several locales. Throws
 * naming the page when either is absent (the page shape changed).
 */
export function extractCatalogUrls(html, { label = METADECKS_CHARACTERS_PAGE } = {}) {
  const found = { combatants: [], partners: [] };
  for (const match of String(html).matchAll(CATALOG_URL)) {
    if (!found[match[1]].includes(match[0])) found[match[1]].push(match[0]);
  }
  const pick = (kind) => {
    const urls = found[kind];
    if (urls.length === 0) {
      throw new Error(`${label}: no ${kind} catalog URL found (page shape changed)`);
    }
    return `https://${urls.find((u) => u.includes('/en/')) ?? urls[0]}`;
  };
  return { combatants: pick('combatants'), partners: pick('partners') };
}

// The game's internal class names. `knight` is the in-game Vanguard; the rest
// are the display name in lower case. The display spelling is the one the
// catalog has always carried (Partner class is the equip join key).
export const CLASS_NAMES = {
  striker: 'Striker',
  knight: 'Vanguard',
  ranger: 'Ranger',
  hunter: 'Hunter',
  psionic: 'Psionic',
  controller: 'Controller',
};

// The game's internal attribute names (`egoType`) → the in-game Attribute.
// Checked against every committed combatant in December 2026.
export const ELEMENT_NAMES = {
  EGO_LOVE: 'Passion',
  EGO_NORMS: 'Order',
  EGO_NARCISSISM: 'Justice',
  EGO_CREED: 'Void',
  EGO_INSTINCT: 'Instinct',
};

// Partner `factionId` → the display spelling the catalog has always carried.
// An empty id means the Partner belongs to no faction.
export const FACTION_NAMES = {
  terrascion: 'Terrascion',
  stella_familia: 'Stella Familia',
  peltion: 'Peltion',
  silayma: 'Sileyma',
  iron_rain: 'Ironrain',
  vagabond: 'Wanderer',
  holy_warcross: 'The Holy Crusaders',
  // Edelyn's faction (December 2026); the game data carries no display text for it.
  zera: 'Zera',
};

const COMBATANT_RARITIES = { SSR: 5, SR: 4 };
const PARTNER_RARITIES = { RARITY_SSR: 5, RARITY_SR: 4, RARITY_R: 3 };

const clean = (s) => (typeof s === 'string' ? s.trim() : '');

// Title-cases an unmapped internal value (`new_class` → `New Class`) so a new
// taxonomy value still ships as readable data; the run warns about it.
const titleCase = (raw) =>
  raw
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');

function listOf(json, label) {
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error(`${label}: expected a non-empty array of units (catalog shape changed)`);
  }
  return json;
}

const charIdOf = (unit) => String(unit?.charId ?? '');

// Shared walk: name, charId, rarity, class, and id minting (pin by charId
// first, then the kebab-case name slug; mintId throws on a duplicate).
// `mapUnit` adds the entity-specific fields.
function mapUnits(units, { label, rarities, pinned, mapUnit }) {
  const unknownVocabulary = [];
  const vocab = (name, field, raw, table) => {
    if (table[raw]) return table[raw];
    unknownVocabulary.push(`${name}: ${field} "${raw}"`);
    return titleCase(raw);
  };
  const taken = new Map();
  const used = new Set();
  const entries = units.map((unit) => {
    const name = clean(unit?.name);
    const charId = charIdOf(unit);
    if (!name || !/^\d+$/.test(charId)) {
      throw new Error(`${label}: unit without a name or numeric charId`);
    }
    const rarity = rarities[clean(unit.rarity)];
    if (!rarity) throw new Error(`${label} ${name}: unexpected rarity "${unit.rarity}"`);
    const rawClass = clean(unit.className).toLowerCase();
    if (!rawClass) throw new Error(`${label} ${name}: className missing`);
    if (pinned?.has(charId)) used.add(charId);
    return {
      id: mintId({ name, sourceId: charId, pinned, taken, separator: '-' }),
      charId,
      name,
      rarity,
      class: vocab(name, 'class', rawClass, CLASS_NAMES),
      ...mapUnit(unit, name, vocab),
    };
  });
  const unusedPins = [...(pinned?.keys() ?? [])].filter((k) => !used.has(k));
  return { entries, unusedPins, unknownVocabulary };
}

/**
 * Maps the combatants catalog to combatant entries. Keeps only units whose
 * `released` is `true` — the catalog also carries the game's unreleased,
 * placeholder, and test units. Throws naming the unit on an unexpected rarity,
 * a missing class or attribute, a duplicate id, and when the payload is empty
 * or lists no released unit.
 * Returns `{ combatants, excludedCount, unusedPins, unknownVocabulary }`.
 */
export function mapCombatants(json, { pinned, label = 'CZN Meta Decks combatants' } = {}) {
  const all = listOf(json, label);
  const released = all.filter((u) => u?.released === true);
  if (released.length === 0) {
    throw new Error(`${label}: no released units (catalog shape changed)`);
  }
  const { entries, ...rest } = mapUnits(released, {
    label,
    rarities: COMBATANT_RARITIES,
    pinned,
    mapUnit: (unit, name, vocab) => {
      const raw = clean(unit.egoType);
      if (!raw) throw new Error(`${label} ${name}: egoType missing`);
      return { element: vocab(name, 'attribute', raw, ELEMENT_NAMES) };
    },
  });
  return { combatants: entries, excludedCount: all.length - released.length, ...rest };
}

/**
 * Maps the partners catalog to Partner entries. The catalog carries no
 * released flag and includes Partners the game has not released yet, so every
 * unit is emitted except those whose `charId` is in `held` (the hold-back
 * seed). Same rules as mapCombatants; `faction` maps through FACTION_NAMES.
 * Returns `{ partners, withheld, unusedHolds, unusedPins, unknownVocabulary }`:
 * `withheld` names the held units present in the catalog, `unusedHolds` the
 * held charIds it lacks.
 */
export function mapPartners(
  json,
  { pinned, held = new Map(), label = 'CZN Meta Decks partners' } = {},
) {
  const all = listOf(json, label);
  const shown = all.filter((u) => !held.has(charIdOf(u)));
  const present = new Set(all.map(charIdOf));
  const { entries, ...rest } = mapUnits(shown, {
    label,
    rarities: PARTNER_RARITIES,
    pinned,
    mapUnit: (unit, name, vocab) => {
      const raw = clean(unit.factionId).toLowerCase();
      return { faction: raw ? vocab(name, 'faction', raw, FACTION_NAMES) : null };
    },
  });
  return {
    partners: entries,
    withheld: all.filter((u) => held.has(charIdOf(u))).map((u) => clean(u.name)),
    unusedHolds: [...held.keys()].filter((charId) => !present.has(charId)),
    ...rest,
  };
}

/** The kebab-case name slug every Combatant, Partner, and set id is minted as. */
export const mintedId = (name) => slugify(name, '-');

export const portraitUrl = (charId) =>
  `${METADECKS_CDN}/face/character/portrait_character_${charId}.webp`;
export const faceIconUrl = (charId) =>
  `${METADECKS_CDN}/face/character/face_character_${charId}.webp`;
