/**
 * Presentation maps for the verbatim source taxonomy stored in the character
 * catalog. Reactor Attribute and Identity names are already display-ready, so
 * the label is the raw string; these maps own only the badge-class modifier,
 * with a neutral `unknown` fallback so an unmapped future source value still
 * renders without a code change.
 */

export interface BadgeMeta {
  label: string;
  modifier: string;
}

/** Reactor Attributes at launch. */
const ATTRIBUTE_MODIFIERS = new Set([
  'ignis',
  'glacies',
  'fulmen',
  'gravitas',
  'radiatio',
  'alba',
  'ferrugo',
]);

/** Identities at launch. */
const IDENTITY_MODIFIERS = new Set(['hero', 'guardian', 'outlaw', 'victim', 'saviour', 'witness']);

function knownOrUnknown(value: string, known: Set<string>): BadgeMeta {
  const modifier = value.toLowerCase();
  return { label: value, modifier: known.has(modifier) ? modifier : 'unknown' };
}

export function getAttributeBadge(attribute: string): BadgeMeta {
  return knownOrUnknown(attribute, ATTRIBUTE_MODIFIERS);
}

export function getIdentityBadge(identity: string): BadgeMeta {
  return knownOrUnknown(identity, IDENTITY_MODIFIERS);
}

/** Rarity 4 | 5 → `4★` / `5★`; any other number renders raw with the neutral style. */
export function getRarityBadge(rarity: number): BadgeMeta {
  const label = `${rarity}★`;
  return rarity === 5 || rarity === 4
    ? { label, modifier: String(rarity) }
    : { label, modifier: 'unknown' };
}

/** Psyche rank → `P{n}` display label. */
export function formatPsyche(psyche: number): string {
  return `P${psyche}`;
}

/** Motive rank → `R{n}` display label. */
export function formatMotiveRank(rank: number): string {
  return `R${rank}`;
}
