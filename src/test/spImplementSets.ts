import type { SpImplementSet } from '@/data/silver-palace/implementSets';

/**
 * A fixed Silver Palace Implement set catalog for tests, so the generated one
 * (whose names are still being checked against launch sources) is free to
 * change under them. In catalog order: alphabetical by name. Use it with
 *   vi.mock('@/data/silver-palace/implementSets', async () => ({
 *     ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
 *   }));
 */
export const SP_IMPLEMENT_SETS_FIXTURE: SpImplementSet[] = [
  {
    id: 'born-with-a-silver-spoon',
    name: 'Born With a Silver Spoon',
    shortName: 'Spoon',
    pieces: { head: 'Crown', neck: 'Lustre', secondary: 'Fan', accessory: 'Birthright' },
    imageUrl: '/assets/silver-palace/implement-sets/born-with-a-silver-spoon.webp',
  },
  {
    id: 'city-grime-alliance',
    name: 'City Grime Alliance',
    shortName: 'Grime',
    pieces: { head: 'Struggles', neck: 'Storm', secondary: 'Fanfare', accessory: 'Stories' },
    imageUrl: '/assets/silver-palace/implement-sets/city-grime-alliance.webp',
  },
  {
    id: 'elitism',
    name: 'Elitism',
    shortName: 'Elitism',
    pieces: {
      head: 'Technology',
      neck: 'Innovation',
      secondary: 'Industry',
      accessory: 'Efficiency',
    },
    imageUrl: '/assets/silver-palace/implement-sets/elitism.webp',
  },
  {
    id: 'embers-and-flame',
    name: 'Embers and Flame',
    shortName: 'Embers',
    pieces: {
      head: "Phoenix' Nest",
      neck: 'Flickering Eyes',
      secondary: 'Blaze',
      accessory: 'Hope',
    },
    imageUrl: '/assets/silver-palace/implement-sets/embers-and-flame.webp',
  },
];
