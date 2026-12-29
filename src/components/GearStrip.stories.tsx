import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Grade, PieceRating } from '@/utils/scoring';
import { GearStrip } from './GearStrip';

const build = (...slots: [slot: string, grade: Grade | 'empty', farmRank?: 1 | 2][]) =>
  slots.map(([slot, grade, farmRank = null]): PieceRating<string> => ({
    slot,
    isEmpty: grade === 'empty',
    grade: grade === 'empty' ? '' : grade,
    gap: farmRank ? 10 : 0,
    farmRank,
  }));

const meta = {
  title: 'Components/GearStrip',
  component: GearStrip<string>,
  tags: ['autodocs'],
  args: {
    ratings: build(
      ['Head', 'A'],
      ['Hands', 'A'],
      ['Body', 'C', 1],
      ['Feet', 'B', 2],
      ['Sphere', 'S'],
      ['Rope', 'A'],
    ),
    slotLabel: String,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '340px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GearStrip<string>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Grouped: Story = {
  args: {
    groups: [
      { label: 'Relics', slots: ['Head', 'Hands', 'Body', 'Feet'] },
      { label: 'Planar', slots: ['Sphere', 'Rope'] },
    ],
  },
};

/** Empty slots, and a piece with nothing to judge. */
export const EmptyAndUngraded: Story = {
  args: {
    ratings: build(
      ['Slot 1', ''],
      ['Slot 2', 'D'],
      ['Slot 3', 'empty', 1],
      ['Slot 4', 'empty', 2],
      ['Slot 5', 'empty'],
      ['Slot 6', 'B'],
    ),
  },
};

export const NoTarget: Story = { args: { ratings: null } };
