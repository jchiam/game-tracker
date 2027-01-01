/**
 * Rank of the equipped Arc in the preferred-Arcs list. Both sides are catalog
 * ids, so no catalog bridge is needed. Returns the 0-based rank, or null when
 * no Arc is equipped or it is not in the list. Never throws.
 */
export function resolveArcRank(arcId: string | null, arcPreferences: string[]): number | null {
  if (!arcId) return null;
  const idx = arcPreferences.indexOf(arcId);
  return idx === -1 ? null : idx;
}
