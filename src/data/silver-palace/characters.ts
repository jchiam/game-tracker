// Auto-generated from scripts/seeds/sp-characters.json (curated seed; launch data read from Prydwen and cross-checked against the Silver Palace Fandom wiki and silverpalacegame.wiki; images from silverpalacegame.wiki) — do not edit manually.
// Run `node scripts/update-sp-data.mjs` to update.

/** One selectable portrait of a character that has more than one form (the Detective). */
export interface SpCharacterVariant {
  /** Kebab-case key stored on the tracked row (`avatarVariant`). */
  id: string;
  label: string;
  imageUrl: string;
}

export interface SpCharacter {
  /** Hand-assigned kebab-case slug of the launch name, frozen once committed — the stable key tracked rows use. */
  id: string;
  name: string;
  rarity: 4 | 5;
  /** Reactor Attribute display name (Ignis, Glacies, Fulmen, Gravitas, Radiatio, Alba, Ferrugo, …). */
  attribute: string;
  /** Identity display name (Hero, Guardian, Outlaw, Victim, Saviour, Witness, …) — the Motive match key. */
  identity: string;
  /** Combat Style text as the source spells it; null when unknown. Catalog-only. */
  combatStyle: string | null;
  imageUrl: string;
  /** Alternative portraits from the seed; null for a character with one form. */
  variants: SpCharacterVariant[] | null;
}

export const ALL_SP_CHARACTERS: SpCharacter[] = [
  // 5-Stars
  {
    id: 'cinderella',
    name: 'Cinderella',
    rarity: 5,
    attribute: 'Ignis',
    identity: 'Outlaw',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/cinderella.webp',
    variants: null,
  },
  {
    id: 'cynthia-ii',
    name: 'Cynthia II',
    rarity: 5,
    attribute: 'Alba',
    identity: 'Witness',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/cynthia-ii.webp',
    variants: null,
  },
  {
    id: 'detective',
    name: 'Detective',
    rarity: 5,
    attribute: 'Gravitas',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/detective.webp',
    variants: [
      {
        id: 'male',
        label: 'Male',
        imageUrl: '/assets/silver-palace/characters/detective--male.webp',
      },
      {
        id: 'female',
        label: 'Female',
        imageUrl: '/assets/silver-palace/characters/detective--female.webp',
      },
    ],
  },
  {
    id: 'gratia',
    name: 'Gratia',
    rarity: 5,
    attribute: 'Glacies',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/gratia.webp',
    variants: null,
  },
  {
    id: 'morgane',
    name: 'Morgane',
    rarity: 5,
    attribute: 'Ferrugo',
    identity: 'Victim',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/morgane.webp',
    variants: null,
  },
  {
    id: 'red-rose',
    name: 'Red Rose',
    rarity: 5,
    attribute: 'Ignis',
    identity: 'Saviour',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/red-rose.webp',
    variants: null,
  },
  {
    id: 'rex',
    name: 'Rex',
    rarity: 5,
    attribute: 'Fulmen',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/rex.webp',
    variants: null,
  },
  {
    id: 'tinsley',
    name: 'Tinsley',
    rarity: 5,
    attribute: 'Alba',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/tinsley.webp',
    variants: null,
  },
  // 4-Stars
  {
    id: 'alf',
    name: 'Alf',
    rarity: 4,
    attribute: 'Ignis',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/alf.webp',
    variants: null,
  },
  {
    id: 'argos',
    name: 'Argos',
    rarity: 4,
    attribute: 'Glacies',
    identity: 'Witness',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/argos.webp',
    variants: null,
  },
  {
    id: 'bentham',
    name: 'Bentham',
    rarity: 4,
    attribute: 'Glacies',
    identity: 'Outlaw',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/bentham.webp',
    variants: null,
  },
  {
    id: 'captain-kaboom',
    name: 'Captain Kaboom',
    rarity: 4,
    attribute: 'Radiatio',
    identity: 'Saviour',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/captain-kaboom.webp',
    variants: null,
  },
  {
    id: 'cordelia',
    name: 'Cordelia',
    rarity: 4,
    attribute: 'Ignis',
    identity: 'Victim',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/cordelia.webp',
    variants: null,
  },
  {
    id: 'feys',
    name: 'Feys',
    rarity: 4,
    attribute: 'Gravitas',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/feys.webp',
    variants: null,
  },
  {
    id: 'firtho',
    name: 'Firtho',
    rarity: 4,
    attribute: 'Radiatio',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/firtho.webp',
    variants: null,
  },
  {
    id: 'grimm',
    name: 'Grimm',
    rarity: 4,
    attribute: 'Fulmen',
    identity: 'Witness',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/grimm.webp',
    variants: null,
  },
  {
    id: 'gucia',
    name: 'Gucia',
    rarity: 4,
    attribute: 'Alba',
    identity: 'Saviour',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/gucia.webp',
    variants: null,
  },
  {
    id: 'lorin',
    name: 'Lorin',
    rarity: 4,
    attribute: 'Fulmen',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/lorin.webp',
    variants: null,
  },
  {
    id: 'skink',
    name: 'Skink',
    rarity: 4,
    attribute: 'Radiatio',
    identity: 'Outlaw',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/skink.webp',
    variants: null,
  },
  {
    id: 'susan',
    name: 'Susan',
    rarity: 4,
    attribute: 'Gravitas',
    identity: 'Guardian',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/susan.webp',
    variants: null,
  },
];
