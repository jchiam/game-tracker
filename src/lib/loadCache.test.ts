import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  cacheEpoch,
  cacheKey,
  clearAll,
  fetchShared,
  hashSelect,
  prefetchEntry,
  readEntry,
  refreshEntry,
  storeRows,
  writeEntry,
  settleCache,
  settledUser,
  MAX_AGE_MS,
  PREFETCH_FRESH_MS,
} from '@/lib/loadCache';

const KEY = cacheKey('user-1', 'hsr_parties', 'id, name');

describe('loadCache', () => {
  beforeEach(() => {
    clearAll();
    localStorage.clear();
    // Entries below use small timestamps; keep them inside MAX_AGE_MS.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(10_000);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keys by user, table and select shape', () => {
    expect(KEY).toBe(`gt-cache:v1:user-1:hsr_parties:${hashSelect('id, name')}`);
    expect(hashSelect('id, name')).not.toBe(hashSelect('id, name, notes'));
    expect(cacheKey('user-2', 'hsr_parties', 'id, name')).not.toBe(KEY);
  });

  it('round-trips rows with their load time', () => {
    writeEntry(KEY, [{ id: 'a' }], 1000);
    expect(readEntry(KEY)).toEqual({ at: 1000, rows: [{ id: 'a' }] });
  });

  it('misses when the select shape changes', () => {
    writeEntry(KEY, [{ id: 'a' }], 1000);
    expect(readEntry(cacheKey('user-1', 'hsr_parties', 'id, name, notes'))).toBeNull();
  });

  it('treats corrupt or malformed entries as absent', () => {
    localStorage.setItem(KEY, '{not json');
    expect(readEntry(KEY)).toBeNull();
    localStorage.setItem(KEY, JSON.stringify({ at: 'x', rows: [] }));
    expect(readEntry(KEY)).toBeNull();
    localStorage.setItem(KEY, JSON.stringify({ at: 1, rows: 'x' }));
    expect(readEntry(KEY)).toBeNull();
  });

  it('swallows quota errors on write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => writeEntry(KEY, [{ id: 'a' }], 1)).not.toThrow();
  });

  it('prunes the same query stored under another shape, and keeps other queries', () => {
    const oldShape = cacheKey('user-1', 'hsr_parties', 'id');
    const otherTable = cacheKey('user-1', 'hsr_parties_x', 'id');
    writeEntry(oldShape, [], 1);
    writeEntry(otherTable, [], 1);
    writeEntry(KEY, [], 2);
    expect(localStorage.getItem(oldShape)).toBeNull();
    expect(localStorage.getItem(otherTable)).not.toBeNull();
  });

  it('never replaces a newer entry with an older request', () => {
    writeEntry(KEY, [{ id: 'new' }], 2000);
    writeEntry(KEY, [{ id: 'old' }], 1000);
    expect(readEntry(KEY)?.rows).toEqual([{ id: 'new' }]);
  });

  it('shares one in-flight request and stores its rows', async () => {
    let resolve!: (rows: { id: string }[]) => void;
    const run = vi.fn(() => new Promise<{ id: string }[]>((r) => (resolve = r)));
    const first = fetchShared(KEY, run);
    const second = fetchShared(KEY, run);
    resolve([{ id: 'a' }]);
    await expect(first).resolves.toEqual([{ id: 'a' }]);
    await expect(second).resolves.toEqual([{ id: 'a' }]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(readEntry(KEY)?.rows).toEqual([{ id: 'a' }]);
    // Settled: the next call runs again.
    const third = fetchShared(KEY, run);
    resolve([]);
    await third;
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('propagates a failed request and stores nothing', async () => {
    await expect(fetchShared(KEY, () => Promise.reject(new Error('down')))).rejects.toThrow('down');
    expect(readEntry(KEY)).toBeNull();
  });

  it('prefetch skips an entry under the freshness window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(100_000);
    writeEntry(KEY, [], 100_000 - (PREFETCH_FRESH_MS - 1));
    const run = vi.fn(() => Promise.resolve([]));
    await prefetchEntry(KEY, run);
    expect(run).not.toHaveBeenCalled();
    vi.setSystemTime(100_000 + 1);
    await prefetchEntry(KEY, run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('prefetch never rejects and keeps the previous entry', async () => {
    writeEntry(KEY, [{ id: 'a' }], 1);
    await expect(prefetchEntry(KEY, () => Promise.reject(new Error('down')))).resolves.toBe(
      undefined,
    );
    expect(readEntry(KEY)?.rows).toEqual([{ id: 'a' }]);
  });

  it('refresh runs even while a request is in flight, and swallows errors', async () => {
    const pending = fetchShared(KEY, () => new Promise<unknown[]>(() => {}));
    void pending;
    const run = vi.fn(() => Promise.resolve([{ id: 'b' }]));
    await refreshEntry(KEY, run);
    expect(run).toHaveBeenCalledTimes(1);
    expect(readEntry(KEY)?.rows).toEqual([{ id: 'b' }]);
    await expect(refreshEntry(KEY, () => Promise.reject(new Error('x')))).resolves.toBe(undefined);
    expect(readEntry(KEY)?.rows).toEqual([{ id: 'b' }]);
  });

  it('clearAll removes only cache keys, and a request from before it never stores', async () => {
    localStorage.setItem('sb-ref-auth-token', 'keep');
    writeEntry(KEY, [], 1);
    let resolve!: (rows: unknown[]) => void;
    const request = fetchShared(KEY, () => new Promise<unknown[]>((r) => (resolve = r)));
    clearAll();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem('sb-ref-auth-token')).toBe('keep');
    resolve([{ id: 'late' }]);
    await request;
    expect(readEntry(KEY)).toBeNull();
  });

  describe('expiry', () => {
    it('deletes an entry past MAX_AGE_MS instead of reading it', () => {
      writeEntry(KEY, [{ id: 'a' }], 10_000);
      vi.setSystemTime(10_000 + MAX_AGE_MS);
      expect(readEntry(KEY)).not.toBeNull();
      vi.setSystemTime(10_000 + MAX_AGE_MS + 1);
      expect(readEntry(KEY)).toBeNull();
      expect(localStorage.getItem(KEY)).toBeNull();
    });
  });

  describe('settleCache', () => {
    const mine = cacheKey('user-1', 'hsr_tracked_characters', 'id');
    const theirs = cacheKey('user-2', 'hsr_parties', 'id');

    it("keeps only the settled user's live entries", () => {
      writeEntry(KEY, [], 10_000);
      writeEntry(theirs, [], 10_000);
      writeEntry(mine, [], 10_000 - MAX_AGE_MS - 1);
      localStorage.setItem('unrelated', 'kept');
      settleCache('user-1');
      expect(settledUser()).toBe('user-1');
      expect(readEntry(KEY)).not.toBeNull();
      expect(localStorage.getItem(theirs)).toBeNull();
      expect(localStorage.getItem(mine)).toBeNull();
      expect(localStorage.getItem('unrelated')).toBe('kept');
    });

    it('clears every entry when auth settles signed out', () => {
      writeEntry(KEY, [], 10_000);
      writeEntry(theirs, [], 10_000);
      settleCache(null);
      expect(settledUser()).toBeNull();
      expect(readEntry(KEY)).toBeNull();
      expect(readEntry(theirs)).toBeNull();
    });

    it('never stores rows for a user auth did not settle on', async () => {
      let resolve!: (rows: { id: string }[]) => void;
      const pending = fetchShared(
        theirs,
        () => new Promise<{ id: string }[]>((r) => (resolve = r)),
      );
      settleCache('user-1');
      resolve([{ id: 'x' }]);
      await expect(pending).resolves.toEqual([{ id: 'x' }]);
      expect(readEntry(theirs)).toBeNull();

      await fetchShared(KEY, async () => [{ id: 'mine' }]);
      expect(readEntry(KEY)?.rows).toEqual([{ id: 'mine' }]);
    });

    it('drops a request that was running when auth settled signed out', async () => {
      let resolve!: (rows: { id: string }[]) => void;
      const pending = fetchShared(KEY, () => new Promise<{ id: string }[]>((r) => (resolve = r)));
      settleCache(null);
      resolve([{ id: 'x' }]);
      await pending;
      expect(readEntry(KEY)).toBeNull();
      await refreshEntry(KEY, async () => [{ id: 'y' }]);
      expect(readEntry(KEY)).toBeNull();
    });
  });

  describe('storeRows (combined loads)', () => {
    it('stores rows under the key, stamped with the request start', () => {
      storeRows(KEY, [{ id: 'a' }], 9_000, cacheEpoch());
      expect(readEntry(KEY)).toEqual({ at: 9_000, rows: [{ id: 'a' }] });
    });

    it('never overwrites an entry a newer request stored', () => {
      writeEntry(KEY, [{ id: 'newer' }], 9_500);
      storeRows(KEY, [{ id: 'older' }], 9_000, cacheEpoch());
      expect(readEntry(KEY)?.rows).toEqual([{ id: 'newer' }]);
    });

    it('stores nothing for a request that started before a sign-out', () => {
      const startedEpoch = cacheEpoch();
      settleCache(null);
      storeRows(KEY, [{ id: 'a' }], 9_000, startedEpoch);
      expect(readEntry(KEY)).toBeNull();
    });

    it('stores nothing for a user auth did not settle on', () => {
      settleCache('someone-else');
      storeRows(KEY, [{ id: 'a' }], 9_000, cacheEpoch());
      expect(readEntry(KEY)).toBeNull();
    });
  });
});
