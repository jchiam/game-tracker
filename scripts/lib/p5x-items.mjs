// P5X gate items — the roster's two rare-item gates (skills: Everlasting
// Incense, drawn as a golden rose; Mindscape: Venus Gem). Sourced from
// Lufelnet's material calculator images (PNG downloads only — no Lufelnet
// JavaScript is ever evaluated). Rendering and upload are the shared step in
// scripts/lib/item-icons.mjs; the app's table is
// src/pages/persona-5-phantom-x/gateItems.ts.

const LUFEL_ITEM_IMG = 'https://lufel.net/apps/material-calc/img';

export const GAME = 'persona-5-phantom-x';

export const GATE_ITEMS = [
  {
    id: 'everlasting-incense',
    name: 'Everlasting Incense',
    source: `${LUFEL_ITEM_IMG}/skill_rose.png`,
    // The source (322×153) is two roses on one stem; keep the right-hand bloom.
    crop: { left: 126, top: 4, width: 144, height: 144 },
  },
  {
    id: 'venus-gem',
    name: 'Venus Gem',
    source: `${LUFEL_ITEM_IMG}/mind_skill2.png`,
  },
];
