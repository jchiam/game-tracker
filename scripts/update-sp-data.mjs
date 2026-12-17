// Update script for the Silver Palace (SP) character and Motive catalogs.
// Regenerates:
//   - src/data/silver-palace/characters.ts
//   - src/data/silver-palace/motives.ts
//
// The catalogs are curated, not fetched: scripts/seeds/sp-characters.json and
// scripts/seeds/sp-motives.json are the source of truth and are edited by hand
// in a normal PR; src/data/silver-palace/ is never hand-edited. No site that
// carries the game's launch data may be read by a script (www.prydwen.gg
// answers scripts with a bot challenge, which this project does not try to
// pass), so a person reads the launch data and enters it in the seeds. There is
// no scheduled workflow: a new character or Motive is one seed entry and one
// local run of this script.
//
// The script:
//   - validates both seeds (scripts/lib/sp-seeds.mjs: required fields, unique
//     kebab-case ids, rarity, image sources, crop boxes, avatar variants). A
//     failure names the seed and the entry and nothing is written or uploaded.
//   - guards removals: ids are frozen once committed, because tracked rows key
//     on them. A committed id missing from the seed aborts the run unless
//     --allow-removals is passed. A rename in the game changes `name`, never `id`.
//     A committed catalog that cannot be fully read back (hand-edited or
//     reformatted) aborts the run too, because the guard could not be trusted.
//     The codegen and that read-back are in scripts/lib/sp-codegen.mjs.
//   - regenerates the two catalog files, ordered by rarity descending, then
//     name, and prints what was added and removed.
//   - seeds images to ImageKit through the shared pipeline.
//
// Images are the only thing the script downloads. Each seed entry names its
// `imageSource`; the one host used is silverpalacegame.wiki (and its image host
// img.silverpalacegame.wiki), which serves plain requests and allows crawling.
// Its art is from a closed-beta build.
//   - character portraits and avatar variants → ImageKit: /silver_palace/characters
//   - Motive art                              → ImageKit: /silver_palace/motives
// A character portrait is the full-body illustration cut to a head-and-shoulders
// box by the entry's `crop` (`{ left, top, width, height }` in source pixels); a
// variant is uploaded as `{id}--{variantId}.webp`. Motive art is uploaded whole.
// Everything is uploaded as webp. An entry whose `imageSource` is null is
// emitted with its asset path, uploads nothing, and is listed as missing.
// Without an ImageKit private key the run downloads and uploads no image and
// still writes both catalogs.
//
// Usage:
//   node scripts/update-sp-data.mjs                        # only upload missing assets
//   node scripts/update-sp-data.mjs --reupload-all         # force reupload all assets
//   node scripts/update-sp-data.mjs --reupload-characters  # force reupload portraits and variants (after a crop change)
//   node scripts/update-sp-data.mjs --reupload-motives     # force reupload Motive art
//   node scripts/update-sp-data.mjs --allow-removals       # let a run drop committed ids

import { readFile, writeFile, mkdir } from 'fs/promises';
import { resolve } from 'path';
import { setTimeout as sleep } from 'timers/promises';
import {
  ROOT,
  loadLocalEnv,
  initImageKit,
  parseReuploadFlags,
  downloadImage,
  diffByKey,
  formatDiff,
} from './lib/pipeline.mjs';
import {
  assertNoRemovals,
  characterAssets,
  motiveAssets,
  toCatalogCharacters,
  toCatalogMotives,
  validateCharacterSeed,
  validateMotiveSeed,
} from './lib/sp-seeds.mjs';
import {
  CHARACTER_SEED_LABEL,
  MOTIVE_SEED_LABEL,
  PATHS,
  generateCharactersTs,
  generateMotivesTs,
  readCommittedCatalog,
} from './lib/sp-codegen.mjs';
import { toUploadWebp } from './lib/sp-art.mjs';

const DATA_DIR = resolve(ROOT, 'src/data/silver-palace');
const CHARACTERS_TS = resolve(DATA_DIR, 'characters.ts');
const MOTIVES_TS = resolve(DATA_DIR, 'motives.ts');
const CHARACTER_SEED_PATH = resolve(ROOT, 'scripts/seeds/sp-characters.json');
const MOTIVE_SEED_PATH = resolve(ROOT, 'scripts/seeds/sp-motives.json');

// Pause between image downloads, so a run is one slow reader and not a burst.
const DOWNLOAD_DELAY_MS = 300;

loadLocalEnv();
const { enabled: uploadsEnabled, ensureAsset } = initImageKit();

const { all: reuploadAll, flags: reuploadFlags } = parseReuploadFlags(['characters', 'motives']);
const reuploadCharacters = reuploadAll || reuploadFlags.characters;
const reuploadMotives = reuploadAll || reuploadFlags.motives;
const allowRemovals = process.argv.slice(2).includes('--allow-removals');

function reportDiff(added, removed, describe) {
  for (const entry of added) console.log(`    + ${describe(entry)}`);
  for (const entry of removed) console.log(`    - ${entry.name} (${entry.id}, removed)`);
}

// Skip-or-upload loop over the assets sp-seeds.mjs lists, through the shared
// ensureAsset skeleton. Returns the run counters and the ids left without an
// image. Without an ImageKit key nothing is downloaded.
async function seedAssets(assets, { reupload }) {
  const counts = { skipped: 0, uploaded: 0, failed: 0 };
  const missing = [];
  if (!uploadsEnabled) {
    return { counts, missing: assets.filter((a) => !a.imageSource).map((a) => a.id), ran: false };
  }

  for (const { id, localPath, label, imageSource, crop } of assets) {
    if (!imageSource) {
      console.warn(`    No imageSource for ${id}`);
      missing.push(id);
      continue;
    }
    const result = await ensureAsset({
      localPath,
      label,
      reupload,
      mimeType: 'image/webp',
      fetchBuffer: async () => {
        await sleep(DOWNLOAD_DELAY_MS);
        return toUploadWebp(await downloadImage(imageSource), crop);
      },
    });
    counts[result]++;
    if (result === 'failed') missing.push(id);
  }
  return { counts, missing, ran: true };
}

const formatCounts = ({ counts, ran }) =>
  ran
    ? `${counts.uploaded} uploaded, ${counts.skipped} skipped, ${counts.failed} failed`
    : 'not seeded (no ImageKit key)';

async function readSeed(path) {
  return JSON.parse(await readFile(path, 'utf-8'));
}

async function main() {
  // Both seeds are validated and both removal guards run before anything is
  // written or uploaded, so a failure leaves the committed catalogs as they were.
  const characterSeed = validateCharacterSeed(await readSeed(CHARACTER_SEED_PATH), {
    label: CHARACTER_SEED_LABEL,
  });
  const motiveSeed = validateMotiveSeed(await readSeed(MOTIVE_SEED_PATH), {
    label: MOTIVE_SEED_LABEL,
  });
  const characters = toCatalogCharacters(characterSeed, PATHS);
  const motives = toCatalogMotives(motiveSeed, PATHS);
  console.log(`Seeds valid: ${characters.length} characters, ${motives.length} Motives`);

  // A Motive works only on a character of its Identity; one with an Identity no
  // character has could never be offered.
  const identities = new Set(characters.map((c) => c.identity));
  for (const m of motives) {
    if (!identities.has(m.identity)) {
      console.warn(`    Motive ${m.id} has Identity "${m.identity}", which no character has`);
    }
  }

  const [existingCharacters, existingMotives] = await Promise.all([
    readCommittedCatalog(CHARACTERS_TS, 'src/data/silver-palace/characters.ts'),
    readCommittedCatalog(MOTIVES_TS, 'src/data/silver-palace/motives.ts'),
  ]);
  assertNoRemovals({
    kind: 'Character',
    label: CHARACTER_SEED_LABEL,
    existing: existingCharacters,
    next: characters,
    allowRemovals,
  });
  assertNoRemovals({
    kind: 'Motive',
    label: MOTIVE_SEED_LABEL,
    existing: existingMotives,
    next: motives,
    allowRemovals,
  });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(CHARACTERS_TS, generateCharactersTs(characters), 'utf-8');
  await writeFile(MOTIVES_TS, generateMotivesTs(motives), 'utf-8');

  const characterDiff = diffByKey(existingCharacters, characters, (c) => c.id);
  const motiveDiff = diffByKey(existingMotives, motives, (m) => m.id);
  console.log('\nCatalogs written:');
  console.log(
    `  Characters: ${characters.length} total (${formatDiff(characterDiff.added, characterDiff.removed)})`,
  );
  reportDiff(
    characterDiff.added,
    characterDiff.removed,
    (c) => `Character ${c.name} [${c.rarity}★ ${c.attribute} · ${c.identity}]`,
  );
  console.log(
    `  Motives: ${motives.length} total (${formatDiff(motiveDiff.added, motiveDiff.removed)})`,
  );
  reportDiff(
    motiveDiff.added,
    motiveDiff.removed,
    (m) => `Motive ${m.name} (${m.id}) [${m.rarity}★ ${m.identity}]`,
  );

  console.log('\nImages:');
  const portraits = await seedAssets(characterAssets(characterSeed, PATHS), {
    reupload: reuploadCharacters,
  });
  const art = await seedAssets(motiveAssets(motiveSeed, PATHS), { reupload: reuploadMotives });

  console.log('\nDone!');
  console.log(`  Character portraits and variants: ${formatCounts(portraits)}`);
  if (portraits.missing.length > 0) {
    console.warn(`  Missing portraits: ${portraits.missing.join(', ')}`);
  }
  console.log(`  Motive art: ${formatCounts(art)}`);
  if (art.missing.length > 0) console.warn(`  Missing Motive art: ${art.missing.join(', ')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
