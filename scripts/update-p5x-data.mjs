// Auto-update script for Persona 5: The Phantom X (P5X) Thief and Persona data.
// Fetches structured character data from Prydwen's Gatsby page-data endpoints
// (via the CloudFront origin — www.prydwen.gg blocks generic fetchers) and
// regenerates:
//   - src/data/persona-5-phantom-x/thieves.ts
//   - src/data/persona-5-phantom-x/personas.ts
//
// Thieves Prydwen lacks (collab units it has not published yet, or units added
// after the origin's last build) come from the hand-curated overlay seed
// scripts/seeds/p5x-thieves.json. Each seed entry carries the full P5xThief
// shape plus `imageSource` (an https URL for the card art, or null while none
// is sourced) and a free-text `note`. Its `id` is the slug Prydwen will give
// the unit, so tracked rows keyed on it survive the hand-off: once the slug
// appears upstream the fetched entry wins and the run warns to delete the
// seed entry. Validation failures abort the run before any codegen.
// Personas get the same treatment from scripts/seeds/p5x-personas.json (the
// P5xPersona shape minus sourceId/imageUrl, plus imageSource, note, and an
// optional `crop` { left, top, size } face box in source-image pixels, since
// Prydwen's persona icons are face close-ups and other sources ship full art).
// Mindscape Core eligibility (`hasMindscapeCore`) comes from Lufelnet's global
// character table (lufel.net/data/character_info_glb.js, `has_innate: true`),
// scanned as text and never evaluated (scripts/lib/p5x-lufel.mjs). Its Korean
// entry keys join to thief ids only through scripts/seeds/p5x-lufel-pins.json;
// an unpinned flag, a pin outside the catalog, or a dropped committed flag
// aborts the run before any upload or codegen. Lufelnet's KR table
// (lufel.net/data/character_info.js) is read the same way as a report only:
// thieves it flags ahead of global are listed so their pins can be written
// early. It never sets a flag, and a KR fetch or parse failure only warns.
// Downloads card art / icons and uploads to ImageKit CDN:
//   - thief portraits → ImageKit: /persona_5_phantom_x/thieves
//   - persona icons   → ImageKit: /persona_5_phantom_x/personas
//   - gate item icons → ImageKit: /persona_5_phantom_x/items (Everlasting
//     Incense and Venus Gem from Lufelnet's material-calc images, PNG downloads
//     only — table in scripts/lib/p5x-items.mjs, shared step in
//     scripts/lib/item-icons.mjs). A failed icon warns, never aborts.
//
// Image URLs are parsed from each run's freshly fetched page-data JSON (thieves)
// or rendered HTML (personas) — Prydwen's hashed /static/ paths change per site
// build, so they are never hardcoded here.
//
// Usage:
//   node scripts/update-p5x-data.mjs                     # only upload missing assets
//   node scripts/update-p5x-data.mjs --reupload-all      # force reupload all assets
//   node scripts/update-p5x-data.mjs --reupload-thieves  # force reupload thief portraits
//   node scripts/update-p5x-data.mjs --reupload-personas # force reupload persona icons
//   node scripts/update-p5x-data.mjs --reupload-items    # force reupload gate item icons
//   node scripts/update-p5x-data.mjs --allow-removals    # allow clearing a committed Mindscape Core flag

import { readFile, writeFile, mkdir } from 'fs/promises';
import { resolve } from 'path';
import sharp from 'sharp';
import {
  ROOT,
  loadLocalEnv,
  initImageKit,
  parseReuploadFlags,
  fetchJSON,
  fetchText,
  downloadImage,
  mintId,
  jsStr,
  diffByKey,
  applyOverlay,
  validateOverlaySeed,
  formatDiff,
  generatedHeader,
} from './lib/pipeline.mjs';
import { validatePersonaSeed, renderPersonaIcon, findPrefixCollisions } from './lib/p5x-seeds.mjs';
import {
  formatCoreAddedLine,
  parseLufelCharacterData,
  reportKrAhead,
  resolveMindscapeCore,
} from './lib/p5x-lufel.mjs';
import { ensureItemIcons } from './lib/item-icons.mjs';
import { GAME as P5X_GAME, GATE_ITEMS } from './lib/p5x-items.mjs';

// Prydwen's CloudFront origin serves the same page-data JSON as www.prydwen.gg
// without the Cloudflare bot challenge the main domain applies.
const PRYDWEN_ORIGIN = 'https://d2ankz0m1a0dsp.cloudfront.net';
const LIST_PAGE_DATA = `${PRYDWEN_ORIGIN}/page-data/persona-5x/characters/page-data.json`;
const detailPageData = (slug) =>
  `${PRYDWEN_ORIGIN}/page-data/persona-5x/characters/${slug}/page-data.json`;
// Personas: metadata from page-data, image URLs scraped from the rendered grid.
const PERSONA_LIST_PAGE_DATA = `${PRYDWEN_ORIGIN}/page-data/persona-5x/personas/page-data.json`;
const PERSONA_PAGE_HTML = `${PRYDWEN_ORIGIN}/persona-5x/personas/`;

// Hand-curated overlay for thieves the Prydwen origin does not list (see header).
const THIEF_SEED_PATH = resolve(ROOT, 'scripts/seeds/p5x-thieves.json');
const THIEF_SEED_LABEL = 'scripts/seeds/p5x-thieves.json';
const THIEF_SEED_REQUIRED = ['id', 'name', 'codename', 'personaName', 'rarity', 'role', 'element'];
const PERSONA_SEED_PATH = resolve(ROOT, 'scripts/seeds/p5x-personas.json');
const PERSONA_SEED_LABEL = 'scripts/seeds/p5x-personas.json';
const PERSONA_SEED_REQUIRED = ['id', 'name', 'rarity', 'role', 'element'];
// Mindscape Core: Lufelnet's global table + the hand-kept key → id pins.
const LUFEL_GLOBAL_TABLE = 'https://lufel.net/data/character_info_glb.js';
const LUFEL_KR_TABLE = 'https://lufel.net/data/character_info.js';
const LUFEL_PINS_PATH = resolve(ROOT, 'scripts/seeds/p5x-lufel-pins.json');
const allowRemovals = process.argv.slice(2).includes('--allow-removals');

loadLocalEnv();
const { ensureAsset } = initImageKit();

const { all: reuploadAll, flags: reuploadFlags } = parseReuploadFlags([
  'thieves',
  'personas',
  'items',
]);
const reuploadThieves = reuploadAll || reuploadFlags.thieves;
const reuploadPersonas = reuploadAll || reuploadFlags.personas;
const reuploadItems = reuploadAll || reuploadFlags.items;

async function loadExistingThieves() {
  const filePath = resolve(ROOT, 'src/data/persona-5-phantom-x/thieves.ts');
  try {
    const content = await readFile(filePath, 'utf-8');
    const entries = [];
    // Matches the id (always single-quoted slug) and name (single- or
    // double-quoted, per jsStr's Prettier-stable quoting) formatEntry emits.
    const regex = /id:\s*'([^']+)'[^}]*?name:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/gs;
    let match;
    while ((match = regex.exec(content)) !== null) {
      entries.push({ id: match[1], name: match[3].replace(/\\(.)/g, '$1') });
    }
    // Entries hold no nested braces, so [^}] keeps each match inside one entry.
    // A file generated before the field existed reads as all-false (bootstrap).
    const coreRegex = /id:\s*'([^']+)'[^}]*?hasMindscapeCore:\s*true\b/g;
    const core = new Set();
    while ((match = coreRegex.exec(content)) !== null) core.add(match[1]);
    for (const e of entries) e.hasMindscapeCore = core.has(e.id);
    return entries;
  } catch {
    return [];
  }
}

// Reads an overlay seed. A missing file is an empty overlay; the loaders below validate
// it, and a malformed one aborts the run (the catalog is only written from a valid set).
async function readSeed(path) {
  try {
    return JSON.parse(await readFile(path, 'utf-8'));
  } catch (e) {
    if (e?.code === 'ENOENT') return [];
    throw e;
  }
}

async function loadThiefSeed() {
  return validateOverlaySeed(await readSeed(THIEF_SEED_PATH), {
    label: THIEF_SEED_LABEL,
    required: THIEF_SEED_REQUIRED,
    rarities: [4, 5],
  });
}

// Same contract as the thief seed, plus the optional face `crop` box.
async function loadPersonaSeed() {
  return validatePersonaSeed(await readSeed(PERSONA_SEED_PATH), {
    label: PERSONA_SEED_LABEL,
    required: PERSONA_SEED_REQUIRED,
  });
}

// Pull the largest fallback image path out of a Prydwen gatsby image node.
function gatsbyImagePath(imageNode) {
  const src = imageNode?.localFile?.childImageSharp?.gatsbyImageData?.images?.fallback?.src;
  if (!src) return null;
  return `${PRYDWEN_ORIGIN}${src}`;
}

function generateThievesTs(thieves) {
  const fiveStars = thieves.filter((t) => t.rarity === 5);
  const fourStars = thieves.filter((t) => t.rarity === 4);

  const lines = [
    ...generatedHeader(
      'Prydwen (prydwen.gg/persona-5x) plus the hand-curated overlay scripts/seeds/p5x-thieves.json; Mindscape Core flags from Lufelnet (lufel.net)',
      'update-p5x-data.mjs',
    ),
    '',
    'export interface P5xThief {',
    '  id: string;',
    '  name: string;',
    '  codename: string;',
    '  personaName: string;',
    '  rarity: 4 | 5;',
    '  role: string;',
    '  element: string;',
    '  imageUrl: string;',
    '  hasMindscapeCore: boolean;',
    '}',
    '',
    'export const ALL_THIEVES: P5xThief[] = [',
  ];

  // jsStr() keeps the output Prettier-stable (see its definition) — the
  // loadExistingThieves diff on the next run depends on quoting matching
  // exactly what `npm run format` would produce.
  const formatEntry = (t) =>
    [
      `  {`,
      `    id: '${t.id}',`,
      `    name: ${jsStr(t.name)},`,
      `    codename: ${jsStr(t.codename)},`,
      `    personaName: ${jsStr(t.personaName)},`,
      `    rarity: ${t.rarity},`,
      `    role: ${jsStr(t.role)},`,
      `    element: ${jsStr(t.element)},`,
      `    imageUrl: '${t.imageUrl}',`,
      `    hasMindscapeCore: ${t.hasMindscapeCore},`,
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

async function loadExistingPersonas() {
  const filePath = resolve(ROOT, 'src/data/persona-5-phantom-x/personas.ts');
  try {
    const content = await readFile(filePath, 'utf-8');
    const entries = [];
    const idByName = new Map();
    const idBySourceId = new Map();
    // `sourceId` is optional so a catalog generated before it existed still parses — those entries
    // fall back to the name-keyed map for one run (see design D4).
    const regex =
      /id:\s*'([^']+)',(?:\s*sourceId:\s*'([^']+)',)?[^}]*?name:\s*(['"])((?:\\.|(?!\3)[^\\])*)\3/gs;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const [, id, sourceId] = match;
      const name = match[4].replace(/\\(.)/g, '$1');
      entries.push({ id, sourceId, name });
      idByName.set(name, id);
      if (sourceId) idBySourceId.set(sourceId, id);
    }
    return { entries, idByName, idBySourceId };
  } catch {
    return { entries: [], idByName: new Map(), idBySourceId: new Map() };
  }
}

// Persona icons render as gatsby <img> with srcset entries like
// `/static/{hash}/{size}/{unitId}.webp {width}w`. Build a unitId → largest-URL
// map, keeping only the unitIds present in the metadata set (filters page chrome).
function parsePersonaImages(html, unitIds) {
  const re = /\/static\/[a-f0-9]+\/[a-z0-9]+\/(\d+)\.webp\s+(\d+)w/g;
  const best = new Map();
  let m;
  while ((m = re.exec(html)) !== null) {
    const unitId = m[1];
    const width = Number(m[2]);
    if (!unitIds.has(unitId)) continue;
    const prev = best.get(unitId);
    if (!prev || width > prev.width) {
      best.set(unitId, { width, path: m[0].split(/\s+/)[0] });
    }
  }
  return best;
}

function generatePersonasTs(personas) {
  const lines = [
    ...generatedHeader('Prydwen (prydwen.gg/persona-5x)', 'update-p5x-data.mjs'),
    '',
    'export interface P5xPersona {',
    '  id: string;',
    '  /** Upstream Prydwen unitId. Pins `id` across renames — see mintId in scripts/lib/pipeline.mjs. */',
    '  sourceId: string;',
    '  name: string;',
    '  rarity: number;',
    '  role: string;',
    '  element: string;',
    '  imageUrl: string;',
    '}',
    '',
    'export const ALL_PERSONAS: P5xPersona[] = [',
  ];

  const formatEntry = (p) =>
    [
      `  {`,
      `    id: '${p.id}',`,
      `    sourceId: '${p.sourceId}',`,
      `    name: ${jsStr(p.name)},`,
      `    rarity: ${p.rarity},`,
      `    role: ${jsStr(p.role)},`,
      `    element: ${jsStr(p.element)},`,
      `    imageUrl: '${p.imageUrl}',`,
      `  },`,
    ].join('\n');

  lines.push(...personas.map(formatEntry));
  lines.push('];', '');
  return lines.join('\n');
}

async function processPersonas() {
  console.log('\nFetching P5X persona list from Prydwen...');
  const [
    listData,
    html,
    { entries: existingPersonas, idByName: existingIdsByName, idBySourceId: existingIdsBySourceId },
    seed,
  ] = await Promise.all([
    fetchJSON(PERSONA_LIST_PAGE_DATA),
    fetch(PERSONA_PAGE_HTML).then((r) => {
      if (!r.ok) throw new Error(`Failed to fetch ${PERSONA_PAGE_HTML}: ${r.status}`);
      return r.text();
    }),
    loadExistingPersonas(),
    loadPersonaSeed(),
  ]);

  const nodes = listData?.result?.data?.allCharacters?.nodes;
  if (!Array.isArray(nodes) || nodes.length === 0) {
    throw new Error('Prydwen persona page-data shape changed: allCharacters.nodes missing/empty');
  }
  console.log(`  ${nodes.length} personas listed`);

  const unitIds = new Set(nodes.map((n) => String(n.unitId)));
  const imageByUnit = parsePersonaImages(html, unitIds);

  const clean = (s, fallback = '') => (s ?? fallback).trim();
  const personas = [];
  let imgCount = 0;
  const failedImages = [];

  // Pin map: Prydwen unitId → already-minted catalog id. Bootstrapped by name for entries generated
  // before `sourceId` existed, so the first run after that field landed re-pins them in place
  // instead of re-minting from the current name (design D4).
  const pinnedIds = new Map(existingIdsBySourceId);
  for (const node of nodes) {
    const key = String(node.unitId);
    if (!pinnedIds.has(key) && existingIdsByName.has(node.name)) {
      pinnedIds.set(key, existingIdsByName.get(node.name));
    }
  }
  const takenIds = new Map();

  for (const node of nodes) {
    const id = mintId({
      name: node.name,
      sourceId: node.unitId,
      pinned: pinnedIds,
      taken: takenIds,
      separator: '-',
      fallbackPrefix: 'persona',
    });
    const imageUrl = `/assets/persona-5-phantom-x/personas/${id}.webp`;
    const img = imageByUnit.get(String(node.unitId));

    if (img) {
      const result = await ensureAsset({
        localPath: imageUrl,
        label: `Icon for ${node.name}`,
        reupload: reuploadPersonas,
        mimeType: 'image/webp',
        fetchBuffer: async () => {
          const raw = await downloadImage(`${PRYDWEN_ORIGIN}${img.path}`);
          return sharp(raw).resize(256, 256, { fit: 'cover' }).webp().toBuffer();
        },
      });
      if (result === 'uploaded') imgCount++;
      if (result === 'failed') failedImages.push(id);
    } else {
      console.warn(`    No image found in rendered grid for ${node.name}`);
      failedImages.push(id);
    }

    const rarity = Number(node.rarity);
    personas.push({
      id,
      sourceId: String(node.unitId),
      name: clean(node.name),
      rarity: Number.isFinite(rarity) ? rarity : 0,
      role: clean(node.job, 'Unknown'),
      element: clean(node.element, 'Unknown'),
      imageUrl,
    });
  }

  // Overlay: seed personas Prydwen lacks. A seed entry's `id` is the slug Prydwen's name will mint,
  // and once Prydwen lists it the name-keyed pin bootstrap above carries that id over to the real
  // unitId — so the seed entry is shadowed and must be deleted by hand.
  const overlay = seed.map((p) => ({
    id: p.id,
    sourceId: `seed:${p.id}`,
    name: clean(p.name),
    rarity: p.rarity,
    role: clean(p.role),
    element: clean(p.element),
    imageUrl: `/assets/persona-5-phantom-x/personas/${p.id}.webp`,
  }));
  const { entries: merged, shadowed } = applyOverlay(personas, overlay, (p) => p.id);
  console.log(`  ${merged.length - personas.length} personas overlaid from ${PERSONA_SEED_LABEL}`);
  for (const p of shadowed) {
    console.warn(`    Seed entry ${p.id} is now on Prydwen — delete it from ${PERSONA_SEED_LABEL}`);
  }
  for (const { seedId, fetchedId } of findPrefixCollisions(
    personas.map((p) => p.id),
    overlay.map((p) => p.id),
  )) {
    console.warn(
      `    Seed entry ${seedId} looks like Prydwen's ${fetchedId} — check it is not a duplicate`,
    );
  }
  for (const p of seed.filter((s) => !shadowed.some((x) => x.id === s.id))) {
    const imageUrl = `/assets/persona-5-phantom-x/personas/${p.id}.webp`;
    if (!p.imageSource) {
      console.warn(`    No imageSource in ${PERSONA_SEED_LABEL} for ${p.id}`);
      failedImages.push(p.id);
      continue;
    }
    const result = await ensureAsset({
      localPath: imageUrl,
      label: `Icon for ${p.name}`,
      reupload: reuploadPersonas,
      mimeType: 'image/webp',
      fetchBuffer: async () => renderPersonaIcon(await downloadImage(p.imageSource), p.crop),
    });
    if (result === 'uploaded') imgCount++;
    if (result === 'failed') failedImages.push(p.id);
  }
  personas.splice(0, personas.length, ...merged);

  // Sort: highest rarity first, then alphabetically within each rarity group.
  personas.sort((a, b) => {
    if (a.rarity !== b.rarity) return b.rarity - a.rarity;
    return a.name.localeCompare(b.name);
  });

  const outPath = resolve(ROOT, 'src/data/persona-5-phantom-x/personas.ts');
  await mkdir(resolve(ROOT, 'src/data/persona-5-phantom-x'), { recursive: true });
  await writeFile(outPath, generatePersonasTs(personas), 'utf-8');

  const { added, removed } = diffByKey(existingPersonas, personas, (p) => p.id);
  console.log(
    `  Personas: ${personas.length} total (${formatDiff(added, removed)}) — ${imgCount} images uploaded`,
  );
  for (const p of added) console.log(`    + ${p.name} [${p.rarity}★ ${p.role} · ${p.element}]`);
  for (const p of removed) console.log(`    - ${p.name} (removed from source)`);
  if (failedImages.length > 0) {
    console.warn(`  Missing persona images: ${failedImages.join(', ')}`);
  }
}

// Prints the KR-ahead heads-up. Advisory only: a fetch or parse failure warns
// and returns, and nothing here touches the flags.
function reportLufelKr(kr, globalData, pins, nameOf) {
  let report;
  try {
    if (kr.error) throw kr.error;
    report = reportKrAhead({ krData: parseLufelCharacterData(kr.text), globalData, pins });
  } catch (err) {
    console.warn(`  ⚠ Lufelnet KR table unavailable, skipping the KR-ahead report: ${err.message}`);
    return;
  }
  const count = report.pinned.length + report.unpinned.length;
  if (count === 0) return;
  console.log(`  Flagged in KR, not yet global: (${count})`);
  for (const { key, id } of report.pinned) console.log(`    ${nameOf.get(id) ?? key} (${id})`);
  for (const { key, nameEn } of report.unpinned) {
    console.log(`    ${key} — ${nameEn ?? '?'} (needs a pin)`);
  }
}

async function main() {
  console.log('Fetching P5X character list from Prydwen...');

  const [listData, existingThieves, seed, lufelGlobalText, lufelKr, lufelPins] = await Promise.all([
    fetchJSON(LIST_PAGE_DATA),
    loadExistingThieves(),
    loadThiefSeed(),
    fetchText(LUFEL_GLOBAL_TABLE),
    // KR is advisory: a failure is carried as a value, never thrown.
    fetchText(LUFEL_KR_TABLE).then(
      (text) => ({ text }),
      (error) => ({ error }),
    ),
    readFile(LUFEL_PINS_PATH, 'utf-8').then(JSON.parse),
  ]);

  const listNodes = listData?.result?.data?.allCharacters?.nodes;
  if (!Array.isArray(listNodes) || listNodes.length === 0) {
    throw new Error('Prydwen list page-data shape changed: allCharacters.nodes missing/empty');
  }
  console.log(`  ${listNodes.length} characters listed`);

  // Fetch every detail page first so a mid-run source failure aborts before
  // any codegen — the catalog is only written from a complete dataset.
  const details = [];
  for (const node of listNodes) {
    const detail = await fetchJSON(detailPageData(node.slug));
    const unit = detail?.result?.data?.currentUnit?.nodes?.[0];
    if (!unit) {
      throw new Error(
        `Prydwen detail page-data shape changed for ${node.slug}: currentUnit missing`,
      );
    }
    const rarity = Number(unit.rarity);
    if (rarity !== 4 && rarity !== 5) {
      throw new Error(`Unexpected rarity "${unit.rarity}" for ${node.slug}`);
    }
    details.push({ node, unit, rarity });
  }

  // Source strings occasionally carry trailing whitespace — normalize.
  const clean = (s, fallback = '') => (s ?? fallback).trim();
  const fetched = details.map(({ node, unit, rarity }) => ({
    id: node.slug,
    name: clean(unit.name),
    codename: clean(unit.codename, unit.name),
    personaName: clean(unit.persona),
    rarity,
    role: clean(unit.job, 'Unknown'),
    element: clean(unit.element, 'Unknown'),
    // Card art (262×358) is the highest-res source; fall back to the square icon.
    sourceUrl: gatsbyImagePath(unit.cardImage) ?? gatsbyImagePath(unit.smallImage),
    missingImageReason: 'No image node in page-data',
  }));
  const overlay = seed.map((t) => ({
    id: t.id,
    name: clean(t.name),
    codename: clean(t.codename),
    personaName: clean(t.personaName),
    rarity: t.rarity,
    role: clean(t.role),
    element: clean(t.element),
    sourceUrl: t.imageSource,
    missingImageReason: `No imageSource in ${THIEF_SEED_LABEL}`,
  }));
  const { entries: units, shadowed } = applyOverlay(fetched, overlay, (t) => t.id);
  console.log(`  ${units.length - fetched.length} thieves overlaid from ${THIEF_SEED_LABEL}`);
  for (const t of shadowed) {
    console.warn(`    Seed entry ${t.id} is now on Prydwen — delete it from ${THIEF_SEED_LABEL}`);
  }

  // Resolve Mindscape Core before any upload or codegen: every guard throws,
  // so a failure leaves ImageKit and thieves.ts untouched.
  const globalData = parseLufelCharacterData(lufelGlobalText);
  const core = resolveMindscapeCore({
    globalData,
    pins: lufelPins,
    catalogIds: new Set(units.map((t) => t.id)),
    committedTrue: existingThieves.filter((t) => t.hasMindscapeCore).map((t) => t.id),
    allowRemovals,
  });
  const nameOf = new Map(units.map((t) => [t.id, t.name]));
  console.log(`  ${core.flaggedIds.size} thieves with Mindscape Core (Lufelnet global)`);
  for (const id of core.added) console.log(formatCoreAddedLine(nameOf.get(id), id));
  for (const id of core.removed) {
    console.warn(`    Mindscape Core cleared (--allow-removals): ${nameOf.get(id)} (${id})`);
  }
  reportLufelKr(lufelKr, globalData, lufelPins, nameOf);

  const thieves = [];
  let imgCount = 0;
  const failedImages = [];

  for (const { sourceUrl, missingImageReason, ...unit } of units) {
    const { id } = unit;
    // Portraits live on ImageKit only — never written into public/assets
    // (the repo stores no game images; imagekit.ts resolves this path to the CDN).
    const imageUrl = `/assets/persona-5-phantom-x/thieves/${id}.webp`;

    if (sourceUrl) {
      const result = await ensureAsset({
        localPath: imageUrl,
        label: `Image for ${unit.name}`,
        reupload: reuploadThieves,
        mimeType: 'image/webp',
        fetchBuffer: async () => {
          const raw = await downloadImage(sourceUrl);
          return sharp(raw).resize(256, 256, { fit: 'cover' }).webp().toBuffer();
        },
      });
      if (result === 'uploaded') imgCount++;
      if (result === 'failed') failedImages.push(id);
    } else {
      console.warn(`    ${missingImageReason} for ${id}`);
      failedImages.push(id);
    }

    thieves.push({ ...unit, imageUrl, hasMindscapeCore: core.flaggedIds.has(id) });
  }

  // Sort: 5-stars first, then alphabetically within each group
  thieves.sort((a, b) => {
    if (a.rarity !== b.rarity) return b.rarity - a.rarity;
    return a.name.localeCompare(b.name);
  });

  const outPath = resolve(ROOT, 'src/data/persona-5-phantom-x/thieves.ts');
  await mkdir(resolve(ROOT, 'src/data/persona-5-phantom-x'), { recursive: true });
  await writeFile(outPath, generateThievesTs(thieves), 'utf-8');

  const { added, removed } = diffByKey(existingThieves, thieves, (t) => t.id);
  console.log('\nDone!');
  console.log(
    `  Thieves : ${thieves.length} total (${formatDiff(added, removed)}) — ${imgCount} images uploaded`,
  );
  for (const t of added) console.log(`    + ${t.name} [${t.rarity}★ ${t.role} · ${t.element}]`);
  for (const t of removed) console.log(`    - ${t.name} (removed from source)`);
  if (failedImages.length > 0) {
    console.warn(`  Missing images: ${failedImages.join(', ')}`);
  }

  await processPersonas();

  // Keep this step last: both catalogs are already written above, so a failed
  // icon only warns and can never block catalog regeneration (p5x-thief-catalog
  // "Icon failure does not block the catalog").
  console.log('\nGate item icons:');
  const items = await ensureItemIcons({
    game: P5X_GAME,
    items: GATE_ITEMS,
    ensureAsset,
    download: downloadImage,
    reupload: reuploadItems,
  });
  console.log(`  Items   : ${items.uploaded} icons uploaded`);
  if (items.failed.length > 0) console.warn(`  Missing item icons: ${items.failed.join(', ')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
