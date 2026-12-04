// Auto-update script for Chaos Zero Nightmare (CZN) Combatant, Partner, and
// Memory Fragment set data. Regenerates:
//   - src/data/chaos-zero-nightmare/combatants.ts
//   - src/data/chaos-zero-nightmare/partners.ts
//   - src/data/chaos-zero-nightmare/fragment_sets.ts
//
// Combatants and Partners: the list, taxonomy, and art all come from CZN Meta
// Decks (cznmetadecks.com), which publishes the game's own unit catalogs as
// hashed JSON on its CDN, keyed by the game's character id (`charId`). The
// catalog URLs are read off the characters page each run
// (scripts/lib/czn-metadecks.mjs). Game8 was the list source until December
// 2026, but its AWS WAF bot challenge blocks GitHub-hosted runners.
//
// Only combatants the catalog marks `released` are emitted. The Partner catalog
// has no released flag and carries Partners the game has not released, so
// scripts/seeds/czn-partner-holds.json withholds those by charId; every other
// Partner is emitted, and each run lists the new ones. Ids are the kebab-case
// slug of the name; scripts/seeds/czn-id-pins.json pins a charId to its
// committed id where the game spells a name differently from the spelling the
// id was minted from (Lillian → lilian). A run that would drop a committed
// combatant, Partner, or set id aborts unless --allow-removals is passed.
//
// The catalog carries no combatant faction, so each committed combatant keeps
// the faction it was generated with and a new combatant gets null (the field is
// catalog-only). Partner factions map from the catalog's `factionId`.
//
// Art: every Meta Decks unit has the game's 804×924 transparent portrait and
// 124² face icon. A combatant uploads two assets: the portrait with its
// transparent margin trimmed, and a square face crop cut from the portrait
// where the face icon matches it (scripts/lib/czn-face-crop.mjs) — the icon
// itself when the match is weak. A Partner uploads the face crop alone, as its
// icon. scripts/seeds/czn-art-overrides.json sets a combatant's face box by hand.
//
// Entries the upstream source lacks come from the hand-curated overlay seeds
// scripts/seeds/czn-combatants.json, scripts/seeds/czn-partners.json, and
// scripts/seeds/czn-fragment-sets.json. Each seed entry carries the catalog
// shape plus `imageSource` (an https URL for the art, or null while none is
// sourced) and a free-text `note`. Its `id` is the id the script would mint for
// the entry (the kebab-case name slug), so tracked rows keyed on it survive the
// hand-off: once the id appears upstream the fetched entry wins and the run
// warns to delete the seed entry. Validation failures abort the run before any
// codegen.
//
// Memory Fragment sets come from Prydwen's CloudFront origin (it stopped
// receiving builds in May 2026; www.prydwen.gg blocks generic fetchers). They
// have no page-data at all: the list is a hardcoded array inside the
// memory-fragments page's webpack component chunk, located each run through
// webpack.stats.json, and the set icons are Gatsby fixed images inlined in the
// same chunk. The chunk is pattern-matched (scripts/lib/czn-fragments.mjs) and
// never evaluated.
//
// Downloads art and uploads to ImageKit CDN:
//   - combatant portraits → ImageKit: /chaos_zero_nightmare/combatants
//   - combatant faces     → ImageKit: /chaos_zero_nightmare/combatant-faces
//   - partner icons       → ImageKit: /chaos_zero_nightmare/partners
//   - set icons           → ImageKit: /chaos_zero_nightmare/fragment-sets
//
// Image URLs are derived from each run's catalogs or chunk — the Meta Decks
// catalog file names and Prydwen's /static/ paths are hashed per site build, so
// they are never hardcoded here. Portraits are uploaded at source resolution as
// webp; the app's default mugshot transform top-anchors a square crop, which is
// why the margin is trimmed first. Face crops and Partner icons are at most
// 256² and never upscaled. Set icons are the 60² Gatsby image (the largest
// Prydwen serves), uploaded at source size.
//
// Usage:
//   node scripts/update-czn-data.mjs                          # only upload missing assets
//   node scripts/update-czn-data.mjs --reupload-all           # force reupload all assets
//   node scripts/update-czn-data.mjs --reupload-combatants    # force reupload combatant portraits and faces
//   node scripts/update-czn-data.mjs --reupload-combatant-faces # force reupload combatant faces only
//   node scripts/update-czn-data.mjs --reupload-partners      # force reupload partner icons
//   node scripts/update-czn-data.mjs --reupload-fragment-sets # force reupload set icons
//   node scripts/update-czn-data.mjs --allow-removals         # let a run drop committed ids

import { readFile, writeFile, mkdir } from 'fs/promises';
import { resolve } from 'path';
import sharp from 'sharp';
import {
  ROOT,
  loadLocalEnv,
  initImageKit,
  parseReuploadFlags,
  fetchJSON,
  downloadImage,
  mintId,
  jsStr,
  diffByKey,
  applyOverlay,
  validateOverlaySeed,
  formatDiff,
  generatedHeader,
} from './lib/pipeline.mjs';
import {
  parseFragmentSetEntries,
  selectFragmentChunkAsset,
  selectFragmentIconPaths,
} from './lib/czn-fragments.mjs';
import {
  assertMintedSeedIds,
  buildHolds,
  buildIdPins,
  missingIds,
  validateArtOverrides,
} from './lib/czn-seeds.mjs';
import {
  METADECKS_CHARACTERS_PAGE,
  METADECKS_PORTRAIT_SIZE,
  extractCatalogUrls,
  mapCombatants,
  mapPartners,
  mintedId,
  portraitUrl,
} from './lib/czn-metadecks.mjs';
import { trimPortrait } from './lib/czn-face-crop.mjs';
import { combatantReuploadModes, seedFaces } from './lib/czn-art.mjs';

// Prydwen's CloudFront origin serves Gatsby page-data without the Cloudflare
// bot challenge www.prydwen.gg applies, but stopped receiving builds in May
// 2026. It is the Memory Fragment set source only.
const PRYDWEN_ORIGIN = 'https://d2ankz0m1a0dsp.cloudfront.net';
const GAME_PATH = 'chaos-zero-nightmare';
// Gatsby's build manifest — maps the stable memory-fragments chunk name to the
// hashed component asset that carries the set array (see czn-fragments.mjs).
const WEBPACK_STATS = `${PRYDWEN_ORIGIN}/webpack.stats.json`;

const DATA_DIR = resolve(ROOT, 'src/data/chaos-zero-nightmare');
const COMBATANTS_TS = resolve(DATA_DIR, 'combatants.ts');
const PARTNERS_TS = resolve(DATA_DIR, 'partners.ts');
const FRAGMENT_SETS_TS = resolve(DATA_DIR, 'fragment_sets.ts');
const PORTRAIT_PATH = (id) => `/assets/chaos-zero-nightmare/combatants/${id}.webp`;
// Derived from the portrait path by getCznCombatantFaceUrl (src/lib/imagekit.ts)
// — the catalog carries no face field.
const FACE_PATH = (id) => `/assets/chaos-zero-nightmare/combatant-faces/${id}.webp`;
const PARTNER_ICON_PATH = (id) => `/assets/chaos-zero-nightmare/partners/${id}.webp`;
const FRAGMENT_SET_ICON_PATH = (id) => `/assets/chaos-zero-nightmare/fragment-sets/${id}.webp`;

// Hand-curated overlays for units the source does not list (see header).
const SEED_PATH = resolve(ROOT, 'scripts/seeds/czn-combatants.json');
const SEED_LABEL = 'scripts/seeds/czn-combatants.json';
const SEED_REQUIRED = ['id', 'name', 'rarity', 'class', 'element'];
const PARTNER_SEED_PATH = resolve(ROOT, 'scripts/seeds/czn-partners.json');
const PARTNER_SEED_LABEL = 'scripts/seeds/czn-partners.json';
const PARTNER_SEED_REQUIRED = ['id', 'name', 'rarity', 'class'];
const FRAGMENT_SET_SEED_PATH = resolve(ROOT, 'scripts/seeds/czn-fragment-sets.json');
const FRAGMENT_SET_SEED_LABEL = 'scripts/seeds/czn-fragment-sets.json';
const FRAGMENT_SET_SEED_REQUIRED = ['id', 'name', 'pieces'];
const ID_PINS_PATH = resolve(ROOT, 'scripts/seeds/czn-id-pins.json');
const ID_PINS_LABEL = 'scripts/seeds/czn-id-pins.json';
// Partners the source lists that the game has not released (see header).
const PARTNER_HOLDS_PATH = resolve(ROOT, 'scripts/seeds/czn-partner-holds.json');
const PARTNER_HOLDS_LABEL = 'scripts/seeds/czn-partner-holds.json';
// Hand-maintained face boxes for combatant face crops (see header).
const ART_OVERRIDES_PATH = resolve(ROOT, 'scripts/seeds/czn-art-overrides.json');
const ART_OVERRIDES_LABEL = 'scripts/seeds/czn-art-overrides.json';
// A set activates at exactly one piece count; anything else is a model change.
const FRAGMENT_SET_PIECES = [2, 4];

const MINTED_ID_SEPARATOR = '-';

loadLocalEnv();
const { ensureAsset } = initImageKit();

const { all: reuploadAll, flags: reuploadFlags } = parseReuploadFlags([
  'combatants',
  'combatant-faces',
  'partners',
  'fragment-sets',
]);
// A portrait reupload redoes the faces cut from it; faces can also be redone alone.
const combatantReupload = combatantReuploadModes({ all: reuploadAll, flags: reuploadFlags });
const reuploadCombatants = combatantReupload.portraits;
const reuploadFaces = combatantReupload.faces;
const reuploadPartners = reuploadAll || reuploadFlags.partners;
const reuploadFragmentSets = reuploadAll || reuploadFlags['fragment-sets'];
const allowRemovals = process.argv.slice(2).includes('--allow-removals');

// Reads the id/name pairs out of a previously generated catalog for the diff.
async function loadExistingEntries(tsPath) {
  try {
    const content = await readFile(tsPath, 'utf-8');
    const entries = [];
    // Matches the id (always single-quoted slug) and name (single- or
    // double-quoted, per jsStr's Prettier-stable quoting) formatEntry emits.
    const regex = /id:\s*'([^']+)'[^}]*?name:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/gs;
    let match;
    while ((match = regex.exec(content)) !== null) {
      entries.push({ id: match[1], name: match[3].replace(/\\(.)/g, '$1') });
    }
    return entries;
  } catch {
    return [];
  }
}

// Reads each committed combatant's faction (id → faction | null). The source
// carries no combatant faction, so the committed value is kept (see header).
async function loadExistingFactions(tsPath) {
  const factions = new Map();
  let content;
  try {
    content = await readFile(tsPath, 'utf-8');
  } catch {
    return factions;
  }
  const regex = /id:\s*'([^']+)'[^}]*?faction:\s*(null|(['"])((?:\\.|(?!\3)[^\\])*)\3)/gs;
  let match;
  while ((match = regex.exec(content)) !== null) {
    factions.set(match[1], match[2] === 'null' ? null : match[4].replace(/\\(.)/g, '$1'));
  }
  return factions;
}

// Reads a seed file. A missing file is an empty overlay; a malformed one aborts
// the run (the catalog is only written from a valid set).
async function readSeed(path) {
  try {
    return JSON.parse(await readFile(path, 'utf-8'));
  } catch (e) {
    if (e?.code === 'ENOENT') return [];
    throw e;
  }
}

// Pins keep a committed id when the game spells a name differently from the
// spelling the id was first minted from (see scripts/seeds/czn-id-pins.json).
async function loadIdPins() {
  const raw = JSON.parse(await readFile(ID_PINS_PATH, 'utf-8'));
  return {
    combatants: buildIdPins(raw.combatants ?? [], { label: `${ID_PINS_LABEL} combatants` }),
    partners: buildIdPins(raw.partners ?? [], { label: `${ID_PINS_LABEL} partners` }),
  };
}
const idPins = await loadIdPins();
const partnerHolds = buildHolds(await readSeed(PARTNER_HOLDS_PATH), {
  label: PARTNER_HOLDS_LABEL,
});

function warnUnusedPins(kind, unusedPins) {
  for (const charId of unusedPins) {
    console.warn(
      `    Pin for charId ${charId} in ${ID_PINS_LABEL} ${kind} matched no emitted unit`,
    );
  }
}

// Unknown taxonomy is emitted as data (neutral badge); say so loudly so a new
// value gets its display spelling added to scripts/lib/czn-metadecks.mjs.
function warnUnknownVocabulary(entries) {
  for (const entry of entries) {
    console.warn(
      `    New taxonomy value from CZN Meta Decks — ${entry} (add its display name to scripts/lib/czn-metadecks.mjs)`,
    );
  }
}

// Tracked rows key on catalog ids: an upstream rename must not orphan them.
// Runs before any upload or codegen, so an abort leaves the catalog as it was.
function assertNoRemovals(kind, existing, next) {
  const missing = missingIds(existing, next);
  if (missing.length > 0 && !allowRemovals) {
    throw new Error(
      `${kind} ids would be removed: ${missing.join(', ')} — tracked rows key on these ids. ` +
        `Pin the old id in ${ID_PINS_LABEL}, fix the seed, or re-run with --allow-removals if the removal is deliberate.`,
    );
  }
}

// A missing override file is an empty seed; a malformed one aborts the run.
async function loadArtOverrides() {
  let raw;
  try {
    raw = JSON.parse(await readFile(ART_OVERRIDES_PATH, 'utf-8'));
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e;
    raw = { combatants: [] };
  }
  return validateArtOverrides(raw, {
    label: ART_OVERRIDES_LABEL,
    portrait: METADECKS_PORTRAIT_SIZE,
  });
}

// Combatant seed ids, like the Partner and set ones, must be the id the script
// mints from the name, or the entry could never hand off.
async function loadCombatantSeed() {
  const seed = validateOverlaySeed(await readSeed(SEED_PATH), {
    label: SEED_LABEL,
    required: SEED_REQUIRED,
    rarities: [4, 5],
  });
  return assertMintedSeedIds(seed, { label: SEED_LABEL, mint: mintedId });
}

// Partner seed ids must be exactly what the script would mint from the name,
// or the entry could never hand off to the fetched one.
async function loadPartnerSeed() {
  const seed = validateOverlaySeed(await readSeed(PARTNER_SEED_PATH), {
    label: PARTNER_SEED_LABEL,
    required: PARTNER_SEED_REQUIRED,
    rarities: [3, 4, 5],
  });
  return assertMintedSeedIds(seed, { label: PARTNER_SEED_LABEL, mint: mintedId });
}

// Set seed entries carry `pieces` instead of `rarity`; the shared validator
// has no slot for it, so the 2-or-4 rule is checked here before the id rule.
async function loadFragmentSetSeed() {
  const seed = validateOverlaySeed(await readSeed(FRAGMENT_SET_SEED_PATH), {
    label: FRAGMENT_SET_SEED_LABEL,
    required: FRAGMENT_SET_SEED_REQUIRED,
  });
  for (const entry of seed) {
    if (!FRAGMENT_SET_PIECES.includes(entry.pieces)) {
      throw new Error(
        `${FRAGMENT_SET_SEED_LABEL} entry ${entry.id}: pieces must be ${FRAGMENT_SET_PIECES.join(' or ')}`,
      );
    }
  }
  return assertMintedSeedIds(seed, { label: FRAGMENT_SET_SEED_LABEL, mint: mintedId });
}

// Source strings occasionally carry trailing whitespace — normalize. `null`
// stays `null` (faction is nullable in the catalog).
const clean = (s) => (typeof s === 'string' ? s.trim() : (s ?? null));

const toWebp = (raw) => sharp(raw).webp().toBuffer();

// Skip-or-upload one image through the shared ensureAsset skeleton. Art is
// uploaded at source size as webp — the app's transforms crop and scale it.
// `transform` turns the downloaded bytes into the uploaded webp.
async function uploadAsset({ localPath, label, sourceUrl, reupload, transform = toWebp }) {
  return ensureAsset({
    localPath,
    label,
    reupload,
    mimeType: 'image/webp',
    fetchBuffer: async () => transform(await downloadImage(sourceUrl)),
  });
}

// Default catalog order: highest rarity first, then alphabetically within each group.
const byRarityThenName = (a, b) => {
  if (a.rarity !== b.rarity) return b.rarity - a.rarity;
  return a.name.localeCompare(b.name);
};
const byName = (a, b) => a.name.localeCompare(b.name);

// Upload-time details that are never catalog fields.
const toCatalogEntry = ({
  sourceUrl: _s,
  missingImageReason: _m,
  transform: _t,
  art: _a,
  ...unit
}) => unit;

// Shared per-entry asset loop: resolves each unit's CDN path, uploads (or
// skips) its art, and returns the catalog entries plus the run counters.
async function seedAssets(units, { localPath, labelFor, reupload, sort = byRarityThenName }) {
  const entries = [];
  const counts = { skipped: 0, uploaded: 0, failed: 0 };
  const missingImages = [];

  for (const unit of units) {
    const { id, sourceUrl, missingImageReason, transform } = unit;
    // Art lives on ImageKit only — never written into public/assets (the repo
    // stores no game images; imagekit.ts resolves this path to the CDN).
    const imageUrl = localPath(id);

    if (sourceUrl) {
      const result = await uploadAsset({
        localPath: imageUrl,
        label: labelFor(unit),
        sourceUrl,
        reupload,
        transform,
      });
      counts[result]++;
      if (result === 'failed') missingImages.push(id);
    } else {
      console.warn(`    ${missingImageReason} for ${id}`);
      missingImages.push(id);
    }

    entries.push({ ...toCatalogEntry(unit), imageUrl });
  }

  entries.sort(sort);

  return { entries, counts, missingImages };
}

function generateCombatantsTs(combatants) {
  const fiveStars = combatants.filter((c) => c.rarity === 5);
  const fourStars = combatants.filter((c) => c.rarity === 4);

  const lines = [
    ...generatedHeader(
      `CZN Meta Decks (cznmetadecks.com, list, taxonomy, portraits, and face icons), plus the hand-curated overlay ${SEED_LABEL}`,
      'update-czn-data.mjs',
    ),
    '',
    'export interface CznCombatant {',
    '  /** Kebab-case name slug — the stable key tracked rows and the overlay seed use. */',
    '  id: string;',
    '  name: string;',
    '  rarity: 4 | 5;',
    '  /** Class display name (Striker, Vanguard, Ranger, Hunter, Psionic, Controller, …). */',
    '  class: string;',
    '  /** Attribute display name (Passion, Order, Justice, Void, Instinct, …). */',
    '  element: string;',
    '  /** Faction text kept from the previous source (the current one lists none); null for newer units. Catalog-only. */',
    '  faction: string | null;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_CZN_COMBATANTS: CznCombatant[] = [',
  ];

  // jsStr() keeps the output Prettier-stable (see its definition) — the
  // loadExistingEntries diff on the next run depends on quoting matching
  // exactly what `npm run format` would produce.
  const formatEntry = (c) =>
    [
      `  {`,
      `    id: '${c.id}',`,
      `    name: ${jsStr(c.name)},`,
      `    rarity: ${c.rarity},`,
      `    class: ${jsStr(c.class)},`,
      `    element: ${jsStr(c.element)},`,
      `    faction: ${c.faction === null ? 'null' : jsStr(c.faction)},`,
      `    imageUrl: '${c.imageUrl}',`,
      `  },`,
    ].join('\n');

  if (fiveStars.length > 0) {
    lines.push('  // 5-Stars');
    lines.push(...fiveStars.map(formatEntry));
  }
  if (fourStars.length > 0) {
    lines.push('  // 4-Stars');
    lines.push(...fourStars.map(formatEntry));
  }

  lines.push('];', '');
  return lines.join('\n');
}

function generatePartnersTs(partners) {
  const lines = [
    ...generatedHeader(
      `CZN Meta Decks (cznmetadecks.com, list, taxonomy, and icons), plus the hand-curated overlay ${PARTNER_SEED_LABEL}`,
      'update-czn-data.mjs',
    ),
    '',
    'export interface CznPartner {',
    '  /** Kebab-case slug of the name — the stable key tracked rows and the overlay seed use. */',
    '  id: string;',
    '  name: string;',
    '  rarity: 3 | 4 | 5;',
    '  /** Class display name — the same vocabulary as CznCombatant.class (the equip join key). */',
    '  class: string;',
    '  /** Faction display name; null when the Partner belongs to none. Catalog-only. */',
    '  faction: string | null;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_CZN_PARTNERS: CznPartner[] = [',
  ];

  const formatEntry = (p) =>
    [
      `  {`,
      `    id: '${p.id}',`,
      `    name: ${jsStr(p.name)},`,
      `    rarity: ${p.rarity},`,
      `    class: ${jsStr(p.class)},`,
      `    faction: ${p.faction === null ? 'null' : jsStr(p.faction)},`,
      `    imageUrl: '${p.imageUrl}',`,
      `  },`,
    ].join('\n');

  for (const rarity of [5, 4, 3]) {
    const group = partners.filter((p) => p.rarity === rarity);
    if (group.length > 0) {
      lines.push(`  // ${rarity}-Stars`);
      lines.push(...group.map(formatEntry));
    }
  }

  lines.push('];', '');
  return lines.join('\n');
}

function generateFragmentSetsTs(sets) {
  const lines = [
    ...generatedHeader(
      `Prydwen (prydwen.gg/${GAME_PATH}/memory-fragments) plus the hand-curated overlay ${FRAGMENT_SET_SEED_LABEL}`,
      'update-czn-data.mjs',
    ),
    '',
    'export interface CznFragmentSet {',
    '  /** Kebab-case slug of the name — the stable key equipped rows, picks, and the overlay seed use. */',
    '  id: string;',
    '  name: string;',
    '  /** Piece count the set activates at. A set is either a 2-piece or a 4-piece set, never both. */',
    '  pieces: 2 | 4;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_CZN_FRAGMENT_SETS: CznFragmentSet[] = [',
  ];

  const formatEntry = (s) =>
    [
      `  {`,
      `    id: '${s.id}',`,
      `    name: ${jsStr(s.name)},`,
      `    pieces: ${s.pieces},`,
      `    imageUrl: '${s.imageUrl}',`,
      `  },`,
    ].join('\n');

  lines.push(...sets.map(formatEntry));
  lines.push('];', '');
  return lines.join('\n');
}

// Both Meta Decks catalogs, located through the characters page (the file
// names are hashed per build, so the URLs are read fresh each run) and mapped
// to catalog entries. Mapping validates the whole payload, so this runs before
// anything is uploaded or written.
async function fetchMetaDecksUnits() {
  console.log(`Fetching CZN combatants and partners via ${METADECKS_CHARACTERS_PAGE}...`);
  const res = await fetch(METADECKS_CHARACTERS_PAGE);
  if (!res.ok) throw new Error(`Failed to fetch ${METADECKS_CHARACTERS_PAGE}: ${res.status}`);
  const urls = extractCatalogUrls(await res.text());
  const [combatants, partners] = await Promise.all([
    fetchJSON(urls.combatants),
    fetchJSON(urls.partners),
  ]);
  return {
    combatants: mapCombatants(combatants, { pinned: idPins.combatants, label: urls.combatants }),
    partners: mapPartners(partners, {
      pinned: idPins.partners,
      held: partnerHolds,
      label: urls.partners,
    }),
  };
}

// Prints the run's added/removed lines; the workflow copies the `+` lines into
// the auto-PR body, so the PR review sees every new unit.
function reportDiff(added, removed, describe) {
  for (const entry of added) console.log(`    + ${describe(entry)}`);
  for (const entry of removed) console.log(`    - ${entry.name} (removed from source)`);
}

async function processCombatants(mapped) {
  console.log('Combatants:');

  const { combatants: listed, excludedCount, unusedPins, unknownVocabulary } = mapped;
  const [existing, factions, seed, overrides] = await Promise.all([
    loadExistingEntries(COMBATANTS_TS),
    loadExistingFactions(COMBATANTS_TS),
    loadCombatantSeed(),
    loadArtOverrides(),
  ]);
  console.log(
    `  ${listed.length} released combatants listed, ${excludedCount} unreleased or placeholder units excluded`,
  );
  warnUnusedPins('combatants', unusedPins);
  warnUnknownVocabulary(unknownVocabulary);

  const listedIds = new Set(listed.map((c) => c.id));
  for (const id of overrides.keys()) {
    if (!listedIds.has(id)) {
      console.warn(`    ${ART_OVERRIDES_LABEL}: override for "${id}" matches no combatant`);
    }
  }

  const fetched = listed.map((c) => ({
    id: c.id,
    name: c.name,
    rarity: c.rarity,
    class: c.class,
    element: c.element,
    faction: factions.get(c.id) ?? null,
    sourceUrl: portraitUrl(c.charId),
    // Meta Decks cut-outs carry a wide transparent margin; trimming it lets the
    // default top-anchored mugshot crop land on the figure.
    transform: trimPortrait,
    art: { charId: c.charId, faceBox: overrides.get(c.id)?.face },
    missingImageReason: 'No portrait',
  }));
  const overlay = seed.map((c) => ({
    id: c.id,
    name: clean(c.name),
    rarity: c.rarity,
    class: clean(c.class),
    element: clean(c.element),
    faction: clean(c.faction) || null,
    sourceUrl: c.imageSource,
    missingImageReason: `No imageSource in ${SEED_LABEL}`,
  }));
  const { entries: units, shadowed } = applyOverlay(fetched, overlay, (c) => c.id);
  console.log(`  ${units.length - fetched.length} combatants overlaid from ${SEED_LABEL}`);
  for (const c of shadowed) {
    console.warn(`    Seed entry ${c.id} is now on CZN Meta Decks — delete it from ${SEED_LABEL}`);
  }

  assertNoRemovals('Combatant', existing, units);

  const {
    entries: combatants,
    counts,
    missingImages,
  } = await seedAssets(units, {
    localPath: PORTRAIT_PATH,
    labelFor: (unit) => `Portrait for ${unit.name}`,
    reupload: reuploadCombatants,
  });

  // One square face crop per combatant, for party slots and picker rows.
  const faces = await seedFaces(units, {
    ensureAsset,
    download: downloadImage,
    facePath: FACE_PATH,
    reupload: reuploadFaces,
  });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(COMBATANTS_TS, generateCombatantsTs(combatants), 'utf-8');

  const { added, removed } = diffByKey(existing, combatants, (c) => c.id);
  console.log('\nDone!');
  console.log(
    `  Combatants: ${combatants.length} total (${formatDiff(added, removed)}) — portraits: ` +
      `${counts.uploaded} uploaded, ${counts.skipped} skipped, ${counts.failed} failed`,
  );
  reportDiff(added, removed, (c) => `Combatant ${c.name} [${c.rarity}★ ${c.class} · ${c.element}]`);
  if (missingImages.length > 0) {
    console.warn(`  Missing portraits: ${missingImages.join(', ')}`);
  }
  console.log(
    `  Combatant faces: ${faces.counts.uploaded} uploaded, ${faces.counts.skipped} skipped, ` +
      `${faces.counts.failed} failed`,
  );
  if (faces.iconFallbacks.length > 0) {
    console.warn(
      `  Faces using the game icon (weak portrait match — add a face box to ${ART_OVERRIDES_LABEL} for a sharper crop): ${faces.iconFallbacks.join(', ')}`,
    );
  }
  if (faces.missing.length > 0) {
    console.warn(`  Missing faces: ${faces.missing.join(', ')}`);
  }
}

async function processPartners(mapped) {
  console.log('\nPartners:');

  const { partners: listed, withheld, unusedHolds, unusedPins, unknownVocabulary } = mapped;
  const [existing, seed] = await Promise.all([loadExistingEntries(PARTNERS_TS), loadPartnerSeed()]);
  console.log(`  ${listed.length} partners listed, ${withheld.length} withheld`);
  for (const name of withheld)
    console.log(`    Withheld ${name} — listed in ${PARTNER_HOLDS_LABEL}`);
  for (const charId of unusedHolds) {
    console.warn(
      `    Hold for charId ${charId} (${partnerHolds.get(charId)}) in ${PARTNER_HOLDS_LABEL} matched no unit — delete it`,
    );
  }
  warnUnusedPins('partners', unusedPins);
  warnUnknownVocabulary(unknownVocabulary);

  const fetched = listed.map((p) => ({
    id: p.id,
    name: p.name,
    rarity: p.rarity,
    class: p.class,
    faction: p.faction,
    sourceUrl: portraitUrl(p.charId),
    art: { charId: p.charId },
  }));
  const overlay = seed.map((p) => ({
    id: p.id,
    name: clean(p.name),
    rarity: p.rarity,
    class: clean(p.class),
    faction: clean(p.faction) || null,
    sourceUrl: p.imageSource,
  }));
  const { entries: units, shadowed } = applyOverlay(fetched, overlay, (p) => p.id);
  console.log(`  ${units.length - fetched.length} partners overlaid from ${PARTNER_SEED_LABEL}`);
  for (const p of shadowed) {
    console.warn(
      `    Seed entry ${p.id} is now on CZN Meta Decks — delete it from ${PARTNER_SEED_LABEL}`,
    );
  }
  assertNoRemovals('Partner', existing, units);

  // A Partner's icon is the face crop of its portrait (the top square of an
  // overlay image), uploaded at the catalog's imageUrl.
  const icons = await seedFaces(units, {
    ensureAsset,
    download: downloadImage,
    facePath: PARTNER_ICON_PATH,
    labelFor: (unit) => `Icon for partner ${unit.name}`,
    reupload: reuploadPartners,
  });
  const partners = units
    .map((unit) => ({ ...toCatalogEntry(unit), imageUrl: PARTNER_ICON_PATH(unit.id) }))
    .sort(byRarityThenName);

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(PARTNERS_TS, generatePartnersTs(partners), 'utf-8');

  const { added, removed } = diffByKey(existing, partners, (p) => p.id);
  console.log('\nDone!');
  console.log(
    `  Partners: ${partners.length} total (${formatDiff(added, removed)}) — icons: ` +
      `${icons.counts.uploaded} uploaded, ${icons.counts.skipped} skipped, ${icons.counts.failed} failed`,
  );
  reportDiff(added, removed, (p) => `Partner ${p.name} [${p.rarity}★ ${p.class}]`);
  if (icons.iconFallbacks.length > 0) {
    console.warn(
      `  Partner icons using the game icon (weak portrait match): ${icons.iconFallbacks.join(', ')}`,
    );
  }
  if (icons.missing.length > 0) {
    console.warn(`  Missing icons: ${icons.missing.join(', ')}`);
  }
}

// The set list and icons both live in the memory-fragments page component
// chunk; webpack.stats.json names the current hashed asset (see czn-fragments.mjs).
async function fetchFragmentChunk() {
  const stats = await fetchJSON(WEBPACK_STATS);
  const asset = selectFragmentChunkAsset(stats);
  const res = await fetch(`${PRYDWEN_ORIGIN}/${asset}`);
  if (!res.ok) throw new Error(`Failed to fetch ${asset}: ${res.status}`);
  return { asset, source: await res.text() };
}

async function processFragmentSets() {
  console.log('\nFetching CZN Memory Fragment sets from Prydwen...');

  const [{ asset, source }, existing, seed] = await Promise.all([
    fetchFragmentChunk(),
    loadExistingEntries(FRAGMENT_SETS_TS),
    loadFragmentSetSeed(),
  ]);
  const parsed = parseFragmentSetEntries(source);
  const iconPaths = selectFragmentIconPaths(source);
  console.log(`  ${parsed.length} sets listed in ${asset}`);

  // mintId throws on a collision — two names slugifying alike would make one
  // set unpickable under the parent-row set columns.
  const taken = new Map();
  const fetched = parsed.map((entry) => {
    const name = clean(entry.name);
    const iconPath = iconPaths.get(entry.id);
    return {
      id: mintId({ name, sourceId: entry.id, taken, separator: MINTED_ID_SEPARATOR }),
      name,
      pieces: entry.pieces,
      // 60² Gatsby image — the largest set art Prydwen publishes anywhere.
      sourceUrl: iconPath ? `${PRYDWEN_ORIGIN}${iconPath}` : null,
      missingImageReason: 'No icon binding in the memory-fragments chunk',
    };
  });
  const overlay = seed.map((s) => ({
    id: s.id,
    name: clean(s.name),
    pieces: s.pieces,
    sourceUrl: s.imageSource,
    missingImageReason: `No imageSource in ${FRAGMENT_SET_SEED_LABEL}`,
  }));
  const { entries: units, shadowed } = applyOverlay(fetched, overlay, (s) => s.id);
  console.log(`  ${units.length - fetched.length} sets overlaid from ${FRAGMENT_SET_SEED_LABEL}`);
  for (const s of shadowed) {
    console.warn(
      `    Seed entry ${s.id} is now on Prydwen — delete it from ${FRAGMENT_SET_SEED_LABEL}`,
    );
  }

  assertNoRemovals('Memory Fragment set', existing, units);

  const {
    entries: sets,
    counts,
    missingImages,
  } = await seedAssets(units, {
    localPath: FRAGMENT_SET_ICON_PATH,
    labelFor: (unit) => `Icon for set ${unit.name}`,
    reupload: reuploadFragmentSets,
    sort: byName,
  });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(FRAGMENT_SETS_TS, generateFragmentSetsTs(sets), 'utf-8');

  const { added, removed } = diffByKey(existing, sets, (s) => s.id);
  console.log('\nDone!');
  console.log(
    `  Memory Fragment sets: ${sets.length} total (${formatDiff(added, removed)}) — icons: ` +
      `${counts.uploaded} uploaded, ${counts.skipped} skipped, ${counts.failed} failed`,
  );
  reportDiff(added, removed, (s) => `Memory Fragment set ${s.name} [${s.pieces}-PC]`);
  if (missingImages.length > 0) {
    console.warn(`  Missing icons: ${missingImages.join(', ')}`);
  }
}

async function main() {
  // Both catalogs are fetched and validated before anything is uploaded or
  // written, so a source failure leaves every committed catalog as it was.
  const units = await fetchMetaDecksUnits();
  await processCombatants(units.combatants);
  await processPartners(units.partners);
  await processFragmentSets();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
