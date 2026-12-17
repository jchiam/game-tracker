// Shared plumbing for the per-game update scripts (scripts/update-*-data.mjs).
// Game-specific fetching, data mapping, and codegen stay in each script; this
// module owns only the pipeline mechanics that were previously copied verbatim:
// env loading, ImageKit init/existence-check/upload, the per-asset
// skip-or-upload skeleton (ensureAsset), asset-path derivation, reupload-flag
// parsing, fetch/download, slugify/esc, catalog diffing, and the
// generated-file banner.

import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import ImageKit, { toFile } from '@imagekit/nodejs';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Repo root (scripts/lib → ../..). */
export const ROOT = resolve(__dirname, '..', '..');

/** Load .env.local if present (Node 22+ built-in). Call before initImageKit. */
export function loadLocalEnv() {
  try {
    process.loadEnvFile(resolve(ROOT, '.env.local'));
  } catch {
    // No .env.local — rely on environment variables already set (e.g. CI secrets)
  }
}

// Derive ImageKit folder and fileName from a local asset path.
// Path mapping mirrors toImageKitPath() from src/lib/imagekit.ts.
export function toImageKitLocation(localAssetPath) {
  const normalized = localAssetPath.replace(/\\/g, '/');
  const assetsIdx = normalized.indexOf('/assets/');
  if (assetsIdx === -1) return null;
  const segments = normalized
    .slice(assetsIdx)
    .replace(/^\/assets/, '')
    .split('/');
  const mapped = segments.map((seg, i) =>
    i < segments.length - 1 ? seg.replace(/[^a-zA-Z0-9]/g, '_') : seg,
  );
  return {
    fileName: mapped[mapped.length - 1],
    folder: '/' + mapped.slice(0, -1).filter(Boolean).join('/'),
  };
}

/**
 * Reads the IMAGEKIT_* / VITE_IMAGEKIT_* fallback chain at call time, logs
 * whether uploads are enabled, and returns { enabled, existsOnImageKit,
 * uploadToImageKit } closed over the client (or null when no private key).
 */
export function initImageKit() {
  const privateKey =
    process.env.IMAGEKIT_PRIVATE_KEY ?? process.env.VITE_IMAGEKIT_PRIVATE_KEY ?? '';
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY ?? process.env.VITE_IMAGEKIT_PUBLIC_KEY ?? '';
  const urlEndpoint =
    process.env.IMAGEKIT_URL_ENDPOINT ?? process.env.VITE_IMAGEKIT_URL_ENDPOINT ?? '';

  const client = privateKey ? new ImageKit({ privateKey, publicKey, urlEndpoint }) : null;

  if (client) {
    console.log('ImageKit uploads enabled');
  } else {
    console.log('ImageKit uploads skipped (IMAGEKIT_PRIVATE_KEY not set)');
  }

  // Check whether a file already exists on ImageKit. False when not configured.
  async function existsOnImageKit(localAssetPath) {
    if (!client) return false;
    const loc = toImageKitLocation(localAssetPath);
    if (!loc) return false;
    try {
      const existing = await client.assets.list({
        path: loc.folder,
        searchQuery: `name = "${loc.fileName}"`,
        limit: 1,
      });
      return existing.length > 0;
    } catch {
      return false;
    }
  }

  // Upload a buffer to ImageKit using the path derived from a local asset path.
  // Resolves to `false` when the upload did not happen (no path could be derived,
  // or ImageKit refused it), after warning; otherwise to undefined.
  async function uploadToImageKit(buffer, localAssetPath, mimeType = 'image/webp') {
    if (!client) return;
    const loc = toImageKitLocation(localAssetPath);
    if (!loc) {
      console.warn(`    ImageKit: could not derive asset path from ${localAssetPath}`);
      return false;
    }
    try {
      const uploadable = await toFile(buffer, loc.fileName, { type: mimeType });
      await client.files.upload({
        file: uploadable,
        fileName: loc.fileName,
        folder: loc.folder,
        useUniqueFileName: false,
      });
      console.log(`    Uploaded to ImageKit: ${loc.folder}/${loc.fileName}`);
    } catch (e) {
      console.warn(`    ImageKit upload failed: ${e?.message ?? String(e)}`);
      return false;
    }
  }

  /**
   * The per-asset skip-or-upload skeleton shared by every update-script loop:
   * skip when the asset is already on ImageKit (unless `reupload` is set),
   * otherwise call the script's `fetchBuffer` closure and upload the result.
   * Returns 'skipped' | 'uploaded' | 'failed' so callers drive their counters
   * and missing-asset lists off it. Pass `onKit` to short-circuit the
   * existence check when the caller batched it (parallel pre-check).
   */
  async function ensureAsset({ localPath, label, reupload = false, mimeType, onKit, fetchBuffer }) {
    const alreadyOnKit = onKit ?? (!reupload && (await existsOnImageKit(localPath)));
    if (alreadyOnKit) {
      console.log(`    ${label} already on ImageKit, skipping`);
      return 'skipped';
    }
    try {
      const reason = reupload ? 'reupload requested' : 'missing from ImageKit';
      console.log(`    ${label} ${reason} — downloading...`);
      const buffer = await fetchBuffer();
      // uploadToImageKit warns and resolves to false instead of throwing; without
      // this check a refused upload would be counted as uploaded and its asset
      // left out of the caller's missing list.
      if ((await uploadToImageKit(buffer, localPath, mimeType)) === false) return 'failed';
      return 'uploaded';
    } catch (e) {
      console.warn(`    ${label} failed: ${e?.message ?? String(e)}`);
      return 'failed';
    }
  }

  return { enabled: !!client, existsOnImageKit, uploadToImageKit, ensureAsset };
}

/**
 * Parses --reupload-all and --reupload-{type} flags. Returns { all, flags }
 * where flags[type] is true when that type (or all) was requested. Logs the
 * active reupload mode.
 */
export function parseReuploadFlags(types, argv = process.argv.slice(2)) {
  const args = new Set(argv);
  const all = args.has('--reupload-all');
  const flags = {};
  for (const type of types) {
    flags[type] = all || args.has(`--reupload-${type}`);
  }
  if (all) {
    console.log('Reupload mode: all assets');
  } else {
    const active = types.filter((t) => flags[t]);
    if (active.length > 0) console.log(`Reupload mode: ${active.join(' + ')}`);
  }
  return { all, flags };
}

// `init` is an optional fetch RequestInit for sources that need POST bodies
// or custom headers (e.g. the HoyoLab wiki API).
export async function fetchJSON(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

// Fetches a text resource (e.g. a static .js data file that must be scanned as
// text, never evaluated). Same status check as fetchJSON.
export async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.text();
}

// Download a raw image and return the buffer.
export async function downloadImage(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Slugs are Supabase FK ids — output must stay stable across runs.
export function slugify(name, separator = '_') {
  const collapse = new RegExp(`\\${separator}+`, 'g');
  const trim = new RegExp(`^\\${separator}|\\${separator}$`, 'g');
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(collapse, separator)
    .replace(trim, '');
}

// Mint a catalog entry's `id` — the value stored in Supabase FK columns, used as the ImageKit asset
// filename, and keyed on by script-local override maps. It must never change once assigned, so it is
// pinned to the upstream source's own stable key rather than re-derived from the display name (which
// upstream renames freely: N2E's Zankou shipped as '残虹' before localization).
//
// Resolution order:
//   1. `pinned` — the id minted on an earlier run, looked up by sourceId. Wins unconditionally.
//   2. `slugify(name)` — first sighting of this entity.
//   3. `{fallbackPrefix}{separator}{sourceId}` — when the name slugifies to nothing (a fully
//      non-Latin name). Permanent and deliberately so: promoting it later would be an id change.
//
// Throws on a duplicate rather than emitting a catalog with two entries sharing an id — under
// UNIQUE(profile_id, entity_id) that would silently make one of them untrackable.
export function mintId({
  name,
  sourceId,
  pinned,
  taken,
  separator = '_',
  fallbackPrefix = 'unnamed',
}) {
  const key = String(sourceId);
  const id =
    pinned?.get(key) ||
    slugify(name, separator) ||
    `${fallbackPrefix}${separator}${slugify(key, separator)}`;

  if (taken.has(id)) {
    throw new Error(
      `Duplicate catalog id '${id}': '${name}' (sourceId ${key}) collides with '${taken.get(id)}'. ` +
        `Refusing to emit a catalog with a duplicate id.`,
    );
  }
  taken.set(id, `${name} (sourceId ${key})`);
  return id;
}

// Escape single quotes so they're safe inside single-quoted JS string literals.
export function esc(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// Quote a string as a Prettier-stable JS literal for codegen. Prettier prefers double quotes and
// only switches to single quotes to avoid escaping, so a naive `'${esc(s)}'` wrapper produces
// output Prettier immediately rewrites (e.g. `'Good Boy\'s'` → `"Good Boy's"`), churning the
// generated files. Match Prettier's rule: use double quotes for strings containing `'` but no `"`,
// single quotes otherwise. (Strings with both quote kinds are vanishingly rare in these datasets
// and left on the single-quote path.)
export function jsStr(value) {
  const s = String(value);
  if (s.includes("'") && !s.includes('"')) {
    return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return `'${esc(s)}'`;
}

/** Diff two catalog arrays by key: entries in next but not existing are added, and vice versa. */
export function diffByKey(existing, next, keyFn) {
  const existingKeys = new Set(existing.map(keyFn));
  const nextKeys = new Set(next.map(keyFn));
  return {
    added: next.filter((item) => !existingKeys.has(keyFn(item))),
    removed: existing.filter((item) => !nextKeys.has(keyFn(item))),
  };
}

/**
 * Merge a hand-curated overlay (seed entries the upstream source lacks or lags on) into a fetched
 * catalog. Upstream wins: an overlay entry whose key already exists in `fetched` is dropped and
 * returned in `shadowed` so the script can tell the maintainer to delete it from the seed. Entries
 * come back in fetched order followed by the surviving overlay entries in seed order.
 */
export function applyOverlay(fetched, overlay, keyFn) {
  const fetchedKeys = new Set(fetched.map(keyFn));
  const shadowed = overlay.filter((item) => fetchedKeys.has(keyFn(item)));
  const added = overlay.filter((item) => !fetchedKeys.has(keyFn(item)));
  return { entries: [...fetched, ...added], shadowed };
}

const KEBAB_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validate a hand-curated overlay seed (the input to applyOverlay) before any codegen runs. The
 * seed must be a JSON array; every entry must carry each `required` field, a kebab-case `id` unique
 * within the seed (the slug the upstream source will assign, so tracked rows survive the hand-off),
 * a `rarity` from `rarities` when given, and an `imageSource` that is an https URL or `null`.
 * Throws on the first problem, naming the seed and entry; returns the seed unchanged otherwise.
 */
export function validateOverlaySeed(seed, { label, required, rarities }) {
  if (!Array.isArray(seed)) throw new Error(`${label}: seed must be a JSON array`);
  const present = (v) => v !== undefined && v !== null && v !== '';
  const ids = new Set();
  seed.forEach((entry, i) => {
    const where = `${label} entry ${i}${entry?.id ? ` (${entry.id})` : ''}`;
    for (const key of required) {
      if (!present(entry?.[key])) throw new Error(`${where}: missing required field "${key}"`);
    }
    if (!KEBAB_SLUG.test(entry.id)) {
      throw new Error(`${where}: id must be a kebab-case slug (the slug the source will assign)`);
    }
    if (ids.has(entry.id)) throw new Error(`${where}: duplicate id`);
    ids.add(entry.id);
    if (rarities && !rarities.includes(entry.rarity)) {
      throw new Error(`${where}: rarity must be ${rarities.join(' or ')}`);
    }
    if (
      !('imageSource' in entry) ||
      (entry.imageSource !== null && !/^https:\/\/\S+$/.test(entry.imageSource))
    ) {
      throw new Error(`${where}: imageSource must be an https URL or null`);
    }
  });
  return seed;
}

export function formatDiff(added, removed) {
  return added.length || removed.length
    ? `+${added.length} added, -${removed.length} removed`
    : 'no changes';
}

/** The two banner lines every generated src/data file starts with. */
export function generatedHeader(source, scriptName) {
  return [
    `// Auto-generated from ${source} — do not edit manually.`,
    `// Run \`node scripts/${scriptName}\` or trigger the GitHub Actions workflow to update.`,
  ];
}
