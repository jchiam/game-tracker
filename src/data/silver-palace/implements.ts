// Hand-maintained Implement slot model — game knowledge, not generated. The
// update script never writes this file (the generated set catalog lives in
// implementSets.ts). Single source of slot order, labels and empty-cell glyphs
// for the Implement editor, the card's slot grid, Set Fill and the gap rules;
// none of them may re-declare it. A piece's main and sub stat are fixed by its
// set and slot and nothing reads them, so they are not declared here.

export type SpImplementSlot = 'head' | 'neck' | 'secondary' | 'accessory';

/** The four slots in game order. */
export const SP_IMPLEMENT_SLOTS: SpImplementSlot[] = ['head', 'neck', 'secondary', 'accessory'];

/** In-game slot names. */
export const SP_IMPLEMENT_SLOT_LABELS: Record<SpImplementSlot, string> = {
  head: 'Head',
  neck: 'Neck',
  secondary: 'Secondary Weapon',
  accessory: 'Accessory',
};

/** The tracked-character field (and patch key) holding each slot's set id. */
export const SP_IMPLEMENT_SLOT_FIELDS = {
  head: 'implementHead',
  neck: 'implementNeck',
  secondary: 'implementSecondary',
  accessory: 'implementAccessory',
} as const satisfies Record<SpImplementSlot, string>;

/** Glyph shown in a slot cell with no set (or whose set icon fails to load). */
export const SP_IMPLEMENT_SLOT_GLYPHS: Record<SpImplementSlot, string> = {
  head: '♔',
  neck: '❦',
  secondary: '⚔',
  accessory: '◇',
};
