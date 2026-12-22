/**
 * Load Cache (CONTEXT.md): the user's last-loaded raw roster and party rows,
 * kept in localStorage so a page can paint them at once while it refetches.
 * Entries are keyed by user, table, and a hash of the select string, so a
 * release that changes a query's shape never reads an old entry. The
 * persistence factories (`rosterPersistence.ts`) are the only writers.
 */

const PREFIX = 'gt-cache:v1:';

/** A prefetch skips a query whose entry is younger than this. */
export const PREFETCH_FRESH_MS = 30_000;

/**
 * An entry older than this is deleted instead of read, so a device that is
 * left signed in but unused does not keep the user's rows indefinitely.
 */
export const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface CacheEntry<R = unknown> {
  /** When the request that produced these rows started (epoch ms). */
  at: number;
  rows: R[];
}

/** FNV-1a 32-bit, hex. Not cryptographic: it only tells query shapes apart. */
export function hashSelect(select: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < select.length; i++) {
    hash ^= select.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function cacheKey(userId: string, table: string, select: string): string {
  return `${PREFIX}${userId}:${table}:${hashSelect(select)}`;
}

/** The key up to and including the table, shared by every shape of one query. */
function familyOf(key: string): string {
  return key.slice(0, key.lastIndexOf(':') + 1);
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Parses a stored entry; null when unparsable or malformed. */
function parse<R>(raw: string): CacheEntry<R> | null {
  try {
    const entry = JSON.parse(raw) as Partial<CacheEntry<R>>;
    if (typeof entry.at !== 'number' || !Array.isArray(entry.rows)) return null;
    return { at: entry.at, rows: entry.rows };
  } catch {
    return null;
  }
}

const expired = (entry: CacheEntry) => Date.now() - entry.at > MAX_AGE_MS;

/**
 * The stored entry, or null when absent, unparsable, malformed, or past
 * `MAX_AGE_MS` (an expired entry is deleted).
 */
export function readEntry<R = unknown>(key: string): CacheEntry<R> | null {
  const store = storage();
  const raw = store?.getItem(key);
  if (!raw) return null;
  const entry = parse<R>(raw);
  if (entry && expired(entry)) {
    try {
      store?.removeItem(key);
    } catch {
      // Storage unavailable: treat it as absent anyway.
    }
    return null;
  }
  return entry;
}

/**
 * Stores rows unless a newer request already stored its own, and drops the
 * same query's entries under other shapes. Storage errors (quota, private
 * mode) are swallowed: the cache is an optimisation, never a failure.
 */
export function writeEntry<R>(key: string, rows: R[], at: number): void {
  const store = storage();
  if (!store) return;
  try {
    const current = readEntry(key);
    if (current && current.at > at) return;
    const family = familyOf(key);
    for (let i = store.length - 1; i >= 0; i--) {
      const other = store.key(i);
      if (other && other !== key && other.startsWith(family)) store.removeItem(other);
    }
    store.setItem(key, JSON.stringify({ at, rows } satisfies CacheEntry<R>));
  } catch {
    // Quota exceeded or storage unavailable: keep going without the cache.
  }
}

const inflight = new Map<string, Promise<unknown[]>>();
// Bumped by clearAll: a request that started before a sign-out never stores.
let epoch = 0;

/**
 * The user auth last settled on: `undefined` until the first settle (the
 * boot-time warm-up may still run then), `null` when signed out.
 */
let settled: string | null | undefined = undefined;

const settleListeners = new Set<(userId: string | null) => void>();

/**
 * Runs `listener` with the settled user whenever auth settles. A module that
 * holds a user's rows in memory drops them there when the user changed.
 */
export function onSettle(listener: (userId: string | null) => void): void {
  settleListeners.add(listener);
}

/** The user auth settled on, or `undefined` while the first check is running. */
export function settledUser(): string | null | undefined {
  return settled;
}

/** Whether rows for `key` may be stored: never for a user auth did not settle on. */
function storable(key: string): boolean {
  if (settled === undefined) return true;
  return settled !== null && key.startsWith(`${PREFIX}${settled}:`);
}

/** The sign-out epoch now. A combined load notes it when its request starts. */
export function cacheEpoch(): number {
  return epoch;
}

/**
 * Stores rows a request fetched for `key`, unless the user signed out since
 * the request started (`startedEpoch`) or auth settled on someone else.
 * Combined loads (`dashboardLoad`) store each query's rows through it.
 */
export function storeRows<R>(
  key: string,
  rows: R[],
  startedAt: number,
  startedEpoch: number,
): void {
  if (startedEpoch === epoch && storable(key)) writeEntry(key, rows, startedAt);
}

/**
 * Runs the select for `key`, sharing one request between overlapping callers,
 * and stores its rows on success. Rejections propagate to every caller.
 */
export function fetchShared<R>(key: string, run: () => Promise<R[]>): Promise<R[]> {
  const pending = inflight.get(key);
  if (pending) return pending as Promise<R[]>;
  const startedAt = Date.now();
  const startedEpoch = epoch;
  const request = run()
    .then((rows) => {
      storeRows(key, rows, startedAt, startedEpoch);
      return rows;
    })
    .finally(() => {
      if (inflight.get(key) === request) inflight.delete(key);
    });
  inflight.set(key, request);
  return request;
}

/**
 * Runs a fresh select for `key` even when one is in flight (a write just
 * landed, so an older request may predate it), and stores its rows. Errors
 * are swallowed: the next load revalidates anyway.
 */
export async function refreshEntry<R>(key: string, run: () => Promise<R[]>): Promise<void> {
  const startedAt = Date.now();
  const startedEpoch = epoch;
  try {
    const rows = await run();
    storeRows(key, rows, startedAt, startedEpoch);
  } catch {
    // Leave the previous entry in place.
  }
}

/**
 * Warms `key` unless its entry is under `PREFETCH_FRESH_MS` old. Never
 * rejects: a failed prefetch leaves the entry unchanged and shows nothing.
 */
export async function prefetchEntry<R>(key: string, run: () => Promise<R[]>): Promise<void> {
  const entry = readEntry(key);
  if (entry && Date.now() - entry.at < PREFETCH_FRESH_MS) return;
  try {
    await fetchShared(key, run);
  } catch {
    // Silent by design.
  }
}

/**
 * Records the user auth settled on (`useAuth`, on every auth outcome) and
 * deletes every entry that is not theirs or is past `MAX_AGE_MS`. Signed out
 * (`null`), that is every entry. A request still running for another user
 * finishes but never stores its rows.
 */
export function settleCache(userId: string | null): void {
  settled = userId;
  for (const listener of settleListeners) listener(userId);
  if (userId === null) {
    clearAll();
    settled = null;
    return;
  }
  const store = storage();
  if (!store) return;
  const own = `${PREFIX}${userId}:`;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const key = store.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const entry = key.startsWith(own) ? parse(store.getItem(key) ?? '') : null;
      if (!entry || expired(entry)) store.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing to prune.
  }
}

/**
 * Removes every Load Cache entry and forgets in-flight requests and the
 * settled user (tests reset with it; `settleCache(null)` is the sign-out path).
 */
export function clearAll(): void {
  epoch += 1;
  settled = undefined;
  inflight.clear();
  const store = storage();
  if (!store) return;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const key = store.key(i);
      if (key?.startsWith(PREFIX)) store.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing to clear.
  }
}
