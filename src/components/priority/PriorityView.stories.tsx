import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { Session } from '@supabase/supabase-js';
import { PriorityView, type PriorityViewConfig } from './PriorityView';
import { flagGap, levelGap } from '@/utils/buildPriority';
import { getItemIconUrl } from '@/lib/imagekit';
import type { Party } from '@/types';

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  weaponLevel: number;
  skills: boolean;
}

const config: PriorityViewConfig<Unit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    levelGap('weapon', 'Weapon Lv', (u) => u.weaponLevel, 80),
    {
      ...flagGap<Unit>('skills', 'Skills gated', (u) => u.skills),
      icon: () => ({
        src: getItemIconUrl('/assets/persona-5-phantom-x/items/everlasting-incense.webp'),
        alt: '',
      }),
    },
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
  weaponLevel: 80,
  skills: true,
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
  unit('acheron', 'Acheron', { level: 70 }),
  unit('kafka', 'Kafka', { level: 60, weaponLevel: 40, skills: false, isFavorited: true }),
  unit('robin', 'Robin', { weaponLevel: 70 }),
  unit('gallagher', 'Gallagher', { skills: false }),
  unit('march', 'March 7th', { level: 20, weaponLevel: 1 }),
  unit('done', 'Finished Unit'),
];

const parties = [
  party('Abyss A', 'S+', ['acheron', 'kafka', 'done']),
  party('DoT', 'S', ['kafka', 'robin']),
  party('Sustain', 'A', ['gallagher']),
  party('Bench', null, ['march']),
];

const meta = {
  title: 'Components/PriorityView',
  component: PriorityView<Unit>,
  tags: ['autodocs'],
  args: {
    config,
    parties,
    entities,
    session: { user: { id: 'mock-user-id' } } as unknown as Session,
    isAuthLoading: false,
    isLoading: false,
    isLoadError: false,
    onRetry: fn(),
    onSignIn: fn(),
    onOpenEntity: fn(),
  },
} satisfies Meta<typeof PriorityView<Unit>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tier groups, ranked rows, gap chips (one gated), and source parties. */
export const Populated: Story = {};

export const NoParties: Story = { args: { parties: [] } };

export const NothingLeft: Story = {
  args: { parties: [party('Done team', 'S', ['done'])] },
};

export const Loading: Story = { args: { isLoading: true } };

export const LoadError: Story = { args: { isLoadError: true } };

export const SignedOut: Story = { args: { session: null } };
