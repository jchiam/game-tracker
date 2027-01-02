/**
 * Rank of the equipped psychube in the preferred-psychubes list. Both sides are
 * catalog names, because psychubes have no id. Returns the 0-based rank, or
 * null when no psychube is equipped or it is not in the list. Never throws.
 */
export function resolvePsychubeRank(
  psychubeName: string | null,
  psychubePreferences: string[],
): number | null {
  if (!psychubeName) return null;
  const idx = psychubePreferences.indexOf(psychubeName);
  return idx === -1 ? null : idx;
}
