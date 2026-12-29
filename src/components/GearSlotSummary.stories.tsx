import type { Meta, StoryObj } from '@storybook/react-vite';
import { GearSlotSummary } from './GearSlotSummary';

const meta = {
  title: 'Components/GearSlotSummary',
  component: GearSlotSummary,
  tags: ['autodocs'],
  args: {
    label: 'Body',
    setLabel: String,
    rating: {
      slot: 'body',
      isEmpty: false,
      grade: 'C',
      gap: 10,
      farmRank: 1,
      set: { state: 'wrong', equipped: ['Other set'], wanted: ['Pioneer Diver of Dead Waters'] },
      main: { state: 'right', equipped: ['CRIT DMG'], wanted: [] },
      sub: { state: 'partly', met: 1, total: 3, missing: ['SPD', 'ATK%'], alsoCounts: [] },
    },
  },
  decorators: [
    (Story) => (
      <div className="equip-slot-card" style={{ maxWidth: '340px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GearSlotSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullMatch: Story = {
  args: {
    rating: {
      slot: 'body',
      isEmpty: false,
      grade: 'S',
      gap: 0,
      farmRank: null,
      set: { state: 'right', equipped: ['Pioneer Diver of Dead Waters'], wanted: [] },
      main: { state: 'right', equipped: ['CRIT DMG'], wanted: [] },
      sub: { state: 'right', met: 4, total: 4, missing: [], alsoCounts: [] },
    },
  },
};

export const EmptySlot: Story = {
  args: {
    rating: {
      slot: 'body',
      isEmpty: true,
      grade: '',
      gap: 16,
      farmRank: 1,
      set: { state: 'wrong', equipped: [], wanted: ['Pioneer Diver of Dead Waters'] },
      main: { state: 'wrong', equipped: [], wanted: ['CRIT DMG', 'CRIT Rate'] },
      sub: {
        state: 'wrong',
        met: 0,
        total: 3,
        missing: ['CRIT Rate', 'SPD', 'ATK%'],
        alsoCounts: [],
      },
    },
  },
};

/** No target set: only the slot name. */
export const NoTarget: Story = { args: { rating: undefined } };
