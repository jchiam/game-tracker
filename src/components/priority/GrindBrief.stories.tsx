import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { GrindBrief } from './GrindBrief';
import type { PriorityViewConfig } from './PriorityView';
import { equipGap, flagGap, levelGap, scoreGap } from '@/utils/buildPriority';
import { getItemIconUrl } from '@/lib/imagekit';
import type { Party } from '@/types';

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  weapon: boolean;
  weaponLevel: number;
  skills: boolean;
  score: number;
}

const config: PriorityViewConfig<Unit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    equipGap('weapon', 'No Weapon', (u) => u.weapon),
    levelGap(
      'weaponLevel',
      'Weapon Lv',
      (u) => u.weaponLevel,
      80,
      (u) => u.weapon,
    ),
    {
      // Blocked through its gate item icon alone.
      ...flagGap<Unit>('skills', 'Skills gated', (u) => u.skills),
      icon: () => ({
        src: getItemIconUrl('/assets/persona-5-phantom-x/items/everlasting-incense.webp'),
        alt: '',
      }),
    },
    scoreGap('relics', 'Relics', (u) => u.score),
  ],
  // Inline placeholder so the story needs no CDN art.
  resolveImage: () =>
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Crect width='44' height='44' fill='%23555'/%3E%3C/svg%3E",
  nouns: { partiesLower: 'lineups', partiesTab: 'Lineups' },
};

const unit = (id: string, name: string, over: Partial<Unit> = {}): Unit => ({
  id,
  name,
  isFavorited: false,
  level: 80,
  weapon: true,
  weaponLevel: 80,
  skills: true,
  score: 95,
  ...over,
});

const party = (name: string, tier: string | null, ids: string[]): Party => ({
  id: name,
  profileId: 'p',
  name,
  notes: null,
  tier,
  members: ids.map((entityId, slotIndex) => ({ entityId, slotIndex })),
  createdAt: '',
});

const entities = [
  unit('acheron', 'Acheron', { level: 70, weaponLevel: 60 }),
  unit('aglaea', 'Aglaea', { score: 60 }),
  unit('kafka', 'Kafka', { weapon: false }),
  unit('gallagher', 'Gallagher', { skills: false }),
  unit('robin', 'Robin', { weaponLevel: 70, score: 40 }),
  unit('march', 'March 7th', { level: 20 }),
  unit('done', 'Finished Unit'),
];

const parties = [
  party('Abyss A', 'S+', ['acheron', 'aglaea', 'kafka', 'done']),
  party('Sustain', 'S', ['gallagher', 'robin']),
  party('Bench', null, ['march']),
];

const meta = {
  title: 'Components/GrindBrief',
  component: GrindBrief<Unit>,
  tags: ['autodocs'],
  args: {
    config,
    parties,
    entities,
    onOpenEntity: fn(),
    onOpenPriority: fn(),
  },
} satisfies Meta<typeof GrindBrief<Unit>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Top three farmable entities. Acheron (finite work) leads Aglaea (score
 * only) inside S+; Kafka (no weapon) and Gallagher (gate item) are skipped.
 */
export const Populated: Story = {};

/** Fewer than three candidates: every one is shown. */
export const FewerThanThree: Story = {
  args: { parties: [party('Sustain', 'S', ['robin']), party('Bench', null, ['march'])] },
};

/** Score-only work surfaces once nothing finite is left in the tier. */
export const ScoreOnly: Story = {
  args: { parties: [party('Abyss A', 'S+', ['aglaea'])] },
};

/** Only blocked gaps left: the brief renders nothing at all. */
export const NothingFarmable: Story = {
  args: { parties: [party('Stuck', 'S', ['kafka', 'gallagher'])] },
};
