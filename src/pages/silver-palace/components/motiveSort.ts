import type { SpMotive } from '@/data/silver-palace/motives';

/**
 * Display order for every Motive list (equip picker, preferred-Motives
 * options): rarity descending, then name ascending. Returns a new array — the
 * generated catalog's order is never mutated.
 */
export function sortMotivesForDisplay(motives: SpMotive[]): SpMotive[] {
  return [...motives].sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
}
