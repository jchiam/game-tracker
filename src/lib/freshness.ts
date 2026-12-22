/**
 * Freshness (CONTEXT.md) of data a view shows: `fresh` once it came from the
 * network for the settled session (or when nothing was cached and the view
 * shows its loader instead); `cached` while a Load Cache copy is on screen
 * and its refetch runs; `cached-error` when that refetch failed and the copy
 * stays. Anything but `fresh` is read-only.
 */
export type FreshnessStatus = 'fresh' | 'cached' | 'cached-error';

export interface Freshness {
  status: FreshnessStatus;
  /** When the cached copy on screen was loaded (epoch ms); null when fresh. */
  updatedAt: number | null;
}

export const FRESH: Freshness = { status: 'fresh', updatedAt: null };

const RANK: Record<FreshnessStatus, number> = { fresh: 0, cached: 1, 'cached-error': 2 };

/**
 * One line for a view built from several loads (roster + parties): the worst
 * status wins, and the age is the oldest copy's.
 */
export function combineFreshness(...parts: Freshness[]): Freshness {
  let status: FreshnessStatus = 'fresh';
  let updatedAt: number | null = null;
  for (const part of parts) {
    if (RANK[part.status] > RANK[status]) status = part.status;
    if (part.status !== 'fresh' && part.updatedAt !== null) {
      updatedAt = updatedAt === null ? part.updatedAt : Math.min(updatedAt, part.updatedAt);
    }
  }
  return status === 'fresh' ? FRESH : { status, updatedAt };
}

/** "just now", "3 m ago", "2 h ago", "4 d ago". */
export function formatAge(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}
