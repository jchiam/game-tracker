import type { SpCharacter } from '@/data/silver-palace/characters';

/**
 * The one place that picks a character's portrait path. A character with
 * Avatar Variants shows the chosen one, or the first variant when no choice is
 * stored or the stored id is no longer in the catalog. A character without
 * variants shows its own image.
 */
export function resolveCharacterImage(
  character: Pick<SpCharacter, 'imageUrl' | 'variants'>,
  avatarVariant: string | null,
): string {
  const variants = character.variants;
  if (!variants || variants.length === 0) return character.imageUrl;
  return (variants.find((v) => v.id === avatarVariant) ?? variants[0]).imageUrl;
}
