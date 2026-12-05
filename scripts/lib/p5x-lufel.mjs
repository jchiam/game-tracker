// Mindscape Core eligibility for the Persona 5: The Phantom X catalog, sourced
// from Lufelnet's global character table (lufel.net/data/character_info_glb.js).
//
// The table is a JavaScript file (`Object.assign(window.characterData, {...})`),
// not JSON. It is scanned as text here and NEVER evaluated: no eval, Function,
// vm, import, or require touches the downloaded body. Entries are keyed by
// Lufelnet's Korean display name; `has_innate: true` marks a Thief whose
// Mindscape Core is out on the global server. The pins seed
// (scripts/seeds/p5x-lufel-pins.json) is the only join from those keys to
// catalog ids.

const ASSIGNMENT_RE =
  /Object\.assign\(\s*window\.characterData\s*,\s*\{|window\.characterData\s*=\s*\{/g;

const shapeError = (detail) => new Error(`Lufelnet character table shape changed: ${detail}`);

const ESCAPES = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };

// Decodes a string literal's body: \uXXXX, the single-letter escapes, and any
// other escaped character as itself (\" \' \\ \/).
const unescape = (raw) =>
  raw.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) =>
    e.length === 5 ? String.fromCharCode(parseInt(e.slice(1), 16)) : (ESCAPES[e] ?? e),
  );

// Reads the string literal opening at `i` (quote char at text[i]). Returns the
// decoded value and the index just past the closing quote.
function readString(text, i) {
  const quote = text[i];
  let j = i + 1;
  let raw = '';
  while (j < text.length) {
    const c = text[j];
    if (c === '\\') {
      raw += text.slice(j, j + 2);
      j += 2;
      continue;
    }
    if (c === quote) return { value: unescape(raw), end: j + 1 };
    raw += c;
    j++;
  }
  throw shapeError('unterminated string literal');
}

// Skips a comment starting at `i` if there is one; returns the index after it,
// or `i` when text[i] does not open a comment.
function skipComment(text, i) {
  if (text[i] !== '/') return i;
  if (text[i + 1] === '/') {
    const nl = text.indexOf('\n', i);
    return nl === -1 ? text.length : nl + 1;
  }
  if (text[i + 1] === '*') {
    const close = text.indexOf('*/', i + 2);
    if (close === -1) throw shapeError('unterminated block comment');
    return close + 2;
  }
  return i;
}

// Depth-2 properties read from each entry: `has_innate` (Mindscape Core on that
// server) and `name_en` (English name; only the KR table carries it).
const ENTRY_PROPS = new Set(['has_innate', 'name_en']);

const isSpace = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r';

// Scans the object literal whose `{` is at `open`, recording each top-level
// `"key": { ... }` entry, whether that entry's own top-level `has_innate` is
// `true`, and its own top-level `name_en` string. Nested objects inside an
// entry are walked but never inspected, so a property there cannot be credited
// to any key.
function scanObject(text, open, entries) {
  let depth = 0;
  let pendingKey = null; // last string read at depth 1 (a candidate entry key)
  let entryKey = null; // entry currently open at depth 2
  let i = open;
  while (i < text.length) {
    const c = text[i];
    const afterComment = skipComment(text, i);
    if (afterComment !== i) {
      i = afterComment;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      const { value, end } = readString(text, i);
      if (depth === 1) {
        pendingKey = value;
      } else if (depth === 2 && entryKey !== null && ENTRY_PROPS.has(value)) {
        let k = end;
        while (k < text.length && isSpace(text[k])) k++;
        if (text[k] === ':') {
          k++;
          while (k < text.length && isSpace(text[k])) k++;
          const entry = entries.get(entryKey);
          if (value === 'has_innate') {
            if (/^true\b/.test(text.slice(k, k + 5))) entry.hasInnate = true;
          } else if (text[k] === '"' || text[k] === "'" || text[k] === '`') {
            const name = readString(text, k);
            entry.nameEn = name.value;
            i = name.end;
            continue;
          }
        }
      }
      i = end;
      continue;
    }
    if (c === '{') {
      depth++;
      if (depth === 2 && pendingKey !== null) {
        entryKey = pendingKey;
        if (!entries.has(entryKey)) entries.set(entryKey, { hasInnate: false, nameEn: null });
      }
      pendingKey = null;
    } else if (c === '}') {
      depth--;
      if (depth === 1) entryKey = null;
      if (depth === 0) return i + 1;
    } else if (c === ',' && depth === 1) {
      pendingKey = null;
    }
    i++;
  }
  throw shapeError('characterData object never closes');
}

/**
 * Lexically scans a Lufelnet character table and returns
 * `Map<lufelKey, { hasInnate: boolean, nameEn: string | null }>`. Every `Object.assign(window.characterData, {...})`
 * and `window.characterData = {...}` block contributes. Throws a
 * shape-changed error when no such block exists or one never closes.
 */
export function parseLufelCharacterData(text) {
  const entries = new Map();
  let found = 0;
  ASSIGNMENT_RE.lastIndex = 0;
  let match;
  while ((match = ASSIGNMENT_RE.exec(text)) !== null) {
    found++;
    const open = match.index + match[0].length - 1;
    ASSIGNMENT_RE.lastIndex = scanObject(text, open, entries);
  }
  if (found === 0) throw shapeError('no window.characterData assignment found');
  return entries;
}

const PINS_LABEL = 'scripts/seeds/p5x-lufel-pins.json';

/**
 * Validates the pins seed: an array of `{ lufelKey, id, note? }` with non-empty
 * string `lufelKey` and `id`, each unique. Throws naming the seed and entry.
 */
export function validateLufelPins(pins) {
  if (!Array.isArray(pins)) throw new Error(`${PINS_LABEL}: must be a JSON array`);
  const keys = new Set();
  const ids = new Set();
  pins.forEach((pin, index) => {
    const where = `${PINS_LABEL} entry ${index}`;
    if (typeof pin?.lufelKey !== 'string' || pin.lufelKey === '') {
      throw new Error(`${where}: lufelKey must be a non-empty string`);
    }
    if (typeof pin.id !== 'string' || pin.id === '') {
      throw new Error(`${where} (${pin.lufelKey}): id must be a non-empty string`);
    }
    if (keys.has(pin.lufelKey)) throw new Error(`${where}: duplicate lufelKey ${pin.lufelKey}`);
    if (ids.has(pin.id)) throw new Error(`${where}: duplicate id ${pin.id}`);
    keys.add(pin.lufelKey);
    ids.add(pin.id);
  });
  return pins;
}

/**
 * Resolves the global flags to catalog ids and applies every guard before
 * codegen. Returns `{ flaggedIds: Set<string>, added: string[], removed: string[] }`;
 * throws (writing nothing) when a flagged key has no pin, a pin names an id
 * outside the catalog, every flag vanished while committed flags exist (not
 * bypassable), or committed flags would be dropped without `allowRemovals`.
 */
export function resolveMindscapeCore({
  globalData,
  pins,
  catalogIds,
  committedTrue,
  allowRemovals = false,
}) {
  validateLufelPins(pins);
  const pinByKey = new Map(pins.map((p) => [p.lufelKey, p.id]));
  const flaggedKeys = [...globalData].filter(([, e]) => e.hasInnate).map(([key]) => key);

  const unpinned = flaggedKeys.filter((key) => !pinByKey.has(key));
  if (unpinned.length > 0) {
    throw new Error(
      `Lufelnet flags Mindscape Core on unpinned key(s): ${unpinned.join(', ')} — add each to ${PINS_LABEL}`,
    );
  }

  const flaggedIds = new Set(flaggedKeys.map((key) => pinByKey.get(key)));
  const unknown = [...flaggedIds].filter((id) => !catalogIds.has(id));
  if (unknown.length > 0) {
    throw new Error(
      `Mindscape Core pin(s) name thief id(s) not in the catalog: ${unknown.join(', ')} — add the thief to the overlay seed scripts/seeds/p5x-thieves.json first`,
    );
  }

  const committed = new Set(committedTrue);
  if (flaggedIds.size === 0 && committed.size > 0) {
    throw shapeError(
      `no entry carries has_innate: true, but ${committed.size} thief/thieves are committed with Mindscape Core`,
    );
  }

  const removed = [...committed].filter((id) => !flaggedIds.has(id)).sort();
  if (removed.length > 0 && !allowRemovals) {
    throw new Error(
      `Run would clear Mindscape Core on: ${removed.join(', ')} — pass --allow-removals if deliberate`,
    );
  }
  const added = [...flaggedIds].filter((id) => !committed.has(id)).sort();
  return { flaggedIds, added, removed };
}

/**
 * Early-warning report from Lufelnet's KR table: the keys KR flags with
 * `has_innate` that the global table does not. Advisory only — it never sets
 * a flag. Returns `{ pinned: [{ key, id }], unpinned: [{ key, nameEn }] }`,
 * each sorted by key.
 */
export function reportKrAhead({ krData, globalData, pins }) {
  const pinByKey = new Map(pins.map((p) => [p.lufelKey, p.id]));
  const pinned = [];
  const unpinned = [];
  for (const [key, entry] of [...krData].sort(([a], [b]) => a.localeCompare(b))) {
    if (!entry.hasInnate || globalData.get(key)?.hasInnate) continue;
    if (pinByKey.has(key)) pinned.push({ key, id: pinByKey.get(key) });
    else unpinned.push({ key, nameEn: entry.nameEn });
  }
  return { pinned, unpinned };
}

// The weekly workflow greps this exact prefix ('^    ◆ core\+ ') into the PR
// body; change both together.
export const CORE_ADDED_PREFIX = '    ◆ core+ ';

/** The log line printed for each Thief that gains Mindscape Core in a run. */
export const formatCoreAddedLine = (name, id) => `${CORE_ADDED_PREFIX}${name} (${id})`;
