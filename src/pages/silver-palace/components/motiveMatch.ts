/**
 * Rank of the equipped Motive in the preferred-Motives list. Both sides are
 * catalog ids, so no catalog bridge is needed. Returns the 0-based rank, or
 * null when no Motive is equipped or it is not in the list. Never throws.
 */
export function resolveMotiveRank(
  motiveId: string | null,
  motivePreferences: string[],
): number | null {
  if (!motiveId) return null;
  const idx = motivePreferences.indexOf(motiveId);
  return idx === -1 ? null : idx;
}
