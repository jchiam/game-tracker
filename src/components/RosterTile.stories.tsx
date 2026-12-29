import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { RosterTile } from './RosterTile';

const PORTRAIT =
  'https://ui-avatars.com/api/?name=Roster+Tile&background=1a1a1a&color=fff&size=256';

const meta = {
  title: 'Components/RosterTile',
  component: RosterTile,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ width: 120 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    name: 'Acheron',
    imageUrl: PORTRAIT,
    level: 80,
    ladder: { kind: 'ladder', id: 'traces', label: 'Traces' },
    onOpen: fn(),
  },
} satisfies Meta<typeof RosterTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scored: Story = { args: { score: 58, completion: 74.5 } };

export const Unscored: Story = {
  args: {
    name: 'Vertin',
    completion: 100,
    level: 60,
    ladder: { kind: 'ladder', id: 'resonance', label: 'Resonance 7/10' },
  },
};

export const GatedLadder: Story = {
  args: {
    name: 'Ellen',
    level: 60,
    score: 74,
    ladder: {
      kind: 'ladder',
      id: 'skills',
      label: 'Skills gated',
      icon: { src: 'https://ui-avatars.com/api/?name=P&size=32', alt: 'Hamster Cage Pass' },
    },
  },
};

/** Every glance ladder is closed, so the tile falls back to another open gap. */
export const FallbackGap: Story = {
  args: { score: 92, ladder: { kind: 'ladder', id: 'lightCone', label: 'No Light Cone' } },
};

export const Built: Story = { args: { score: 92, ladder: { kind: 'built' } } };

export const Held: Story = {
  args: { score: 58, heldReason: 'no longer matches Traces · Not attained' },
};

export const LongLabel: Story = {
  args: {
    name: 'A Very Long Character Name',
    ladder: { kind: 'ladder', id: 'mindscape', label: 'Inner Mindscape' },
  },
};
