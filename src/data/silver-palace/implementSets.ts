// Auto-generated from scripts/seeds/sp-implement-sets.json (curated seed; launch data read from Prydwen and cross-checked against the Silver Palace Fandom wiki and silverpalacegame.wiki; images from silverpalacegame.wiki) — do not edit manually.
// Run `node scripts/update-sp-data.mjs` to update.

/** The piece name of a set in each Implement slot (slot ids from implements.ts). */
export interface SpImplementPieces {
  head: string;
  neck: string;
  secondary: string;
  accessory: string;
}

export interface SpImplementSet {
  /** Hand-assigned kebab-case slug, frozen once committed — the stable key tracked slots and preferences use. */
  id: string;
  name: string;
  /** Short label for the card digest line. */
  shortName: string;
  pieces: SpImplementPieces;
  imageUrl: string;
}

export const ALL_SP_IMPLEMENT_SETS: SpImplementSet[] = [
  {
    id: 'born-with-a-silver-spoon',
    name: 'Born With a Silver Spoon',
    shortName: 'Spoon',
    pieces: {
      head: 'Resplendent Crown',
      neck: 'Jewelled Lustre',
      secondary: 'Whispers Behind the Fan',
      accessory: 'Noble by Birth',
    },
    imageUrl: '/assets/silver-palace/implement-sets/born-with-a-silver-spoon.webp',
  },
  {
    id: 'centuries-of-wisdom',
    name: 'Centuries of Wisdom',
    shortName: 'Wisdom',
    pieces: {
      head: 'Truth Deduction Methods',
      neck: 'Principles of Universal Motion',
      secondary: 'Path to Scholarly Pursuits',
      accessory: 'Celestial Roamings',
    },
    imageUrl: '/assets/silver-palace/implement-sets/centuries-of-wisdom.webp',
  },
  {
    id: 'city-grime-alliance',
    name: 'City Grime Alliance',
    shortName: 'Grime',
    pieces: {
      head: 'Individual Struggles',
      neck: 'At Home in the Storm',
      secondary: 'Rousing Fanfare',
      accessory: 'Breaking Stories',
    },
    imageUrl: '/assets/silver-palace/implement-sets/city-grime-alliance.webp',
  },
  {
    id: 'cogs-of-the-city',
    name: 'Cogs of the City',
    shortName: 'Cogs',
    pieces: {
      head: 'Non-Dustproof Dust Cap',
      neck: 'Non-Absorbent Towel',
      secondary: 'Non-Turnable Wrench',
      accessory: 'Non-Insulated Lunch Box',
    },
    imageUrl: '/assets/silver-palace/implement-sets/cogs-of-the-city.webp',
  },
  {
    id: 'elitism',
    name: 'Elitism',
    shortName: 'Elitism',
    pieces: {
      head: 'Age of Technology',
      neck: 'Innovation-Led Future',
      secondary: 'Industry of Glory',
      accessory: 'Ultimate Efficiency',
    },
    imageUrl: '/assets/silver-palace/implement-sets/elitism.webp',
  },
  {
    id: 'embers-and-flame',
    name: 'Embers and Flame',
    shortName: 'Embers',
    pieces: {
      head: "Death Is Now the Phoenix' Nest",
      neck: 'Eyes of Flickering Flame',
      secondary: 'Soul-Shaking Blaze',
      accessory: 'To Wait, or to Hope',
    },
    imageUrl: '/assets/silver-palace/implement-sets/embers-and-flame.webp',
  },
  {
    id: 'flora-and-fate',
    name: 'Flora and Fate',
    shortName: 'Flora',
    pieces: {
      head: 'Thorns of the Afflicted',
      neck: 'Death and the Three Riddles',
      secondary: 'Love Is a Rebellious Bird',
      accessory: "Tosca's Kiss",
    },
    imageUrl: '/assets/silver-palace/implement-sets/flora-and-fate.webp',
  },
  {
    id: 'hey-jack',
    name: 'Hey, Jack',
    shortName: 'Jack',
    pieces: {
      head: 'The Blind Man',
      neck: 'The Wisher',
      secondary: 'The Debt Collector',
      accessory: 'The Cheater',
    },
    imageUrl: '/assets/silver-palace/implement-sets/hey-jack.webp',
  },
  {
    id: 'hippocratic-oath',
    name: 'Hippocratic Oath',
    shortName: 'Oath',
    pieces: {
      head: 'Inescapable Ailment',
      neck: 'Rhythm of Life',
      secondary: 'Sole Road to Recovery',
      accessory: 'Trial of a Lifetime',
    },
    imageUrl: '/assets/silver-palace/implement-sets/hippocratic-oath.webp',
  },
  {
    id: 'illusion-of-life',
    name: 'Illusion of Life',
    shortName: 'Illusion',
    pieces: {
      head: 'Swirling Thoughts',
      neck: 'Journey of the Argent Strand',
      secondary: 'Time Cycle',
      accessory: 'Conscious Echoes',
    },
    imageUrl: '/assets/silver-palace/implement-sets/illusion-of-life.webp',
  },
  {
    id: 'queens-divine-right',
    name: "Queen's Divine Right",
    shortName: 'Queen',
    pieces: {
      head: 'The Monarch as State',
      neck: "Fox's Cunning, Lion's Might",
      secondary: 'Terror Over Adoration',
      accessory: 'Fear Not Cruelty',
    },
    imageUrl: '/assets/silver-palace/implement-sets/queens-divine-right.webp',
  },
  {
    id: 'retainers-code',
    name: "Retainer's Code",
    shortName: 'Retainer',
    pieces: {
      head: 'For a Tidy Dwelling',
      neck: 'For a Secret Lock',
      secondary: 'For a Peaceful Sleep',
      accessory: 'For a Fine Afternoon',
    },
    imageUrl: '/assets/silver-palace/implement-sets/retainers-code.webp',
  },
  {
    id: 'seance-whispers',
    name: 'Séance Whispers',
    shortName: 'Séance',
    pieces: {
      head: '"Save Me!"',
      neck: '"Where... Am I...?"',
      secondary: '"Judgement Awaits."',
      accessory: '"Forgive Me..."',
    },
    imageUrl: '/assets/silver-palace/implement-sets/seance-whispers.webp',
  },
  {
    id: 'the-hunter-and-the-hunted',
    name: 'The Hunter and the Hunted',
    shortName: 'Hunter',
    pieces: {
      head: "Hunter's Shadow",
      neck: 'Drawing in the Net',
      secondary: 'A Reckoning of Blood',
      accessory: 'Winner Eats All',
    },
    imageUrl: '/assets/silver-palace/implement-sets/the-hunter-and-the-hunted.webp',
  },
  {
    id: 'the-pre-argent-light',
    name: 'The Pre-Argent Light',
    shortName: 'Pre-Argent',
    pieces: {
      head: 'Earth Bathed in Light',
      neck: 'Cherished Teachings',
      secondary: 'Compassion Enlightens All',
      accessory: 'Fields of Abundance',
    },
    imageUrl: '/assets/silver-palace/implement-sets/the-pre-argent-light.webp',
  },
  {
    id: 'to-serve-and-protect',
    name: 'To Serve and Protect',
    shortName: 'Serve',
    pieces: {
      head: 'Defender of Justice',
      neck: 'Upholder of Order',
      secondary: 'Crusher of Evil',
      accessory: 'Eradicator of the Lawless',
    },
    imageUrl: '/assets/silver-palace/implement-sets/to-serve-and-protect.webp',
  },
];
