import type { Meta, StoryObj } from '@storybook/react-vite';
import { BuildReadout } from './BuildReadout';

const complete = (percent: number) => ({
  percent,
  missingTargets: [],
  noTargetSet: false,
  parts: [],
});

const meta = {
  title: 'Components/BuildReadout',
  component: BuildReadout,
  tags: ['autodocs'],
  args: { completion: complete(74.5), score: 58 },
  decorators: [
    (Story) => (
      <div style={{ display: 'inline-flex' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BuildReadout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scored: Story = {};
export const Done: Story = { args: { completion: complete(100), score: 100 } };

/** A game that does not score gear passes no score. */
export const Unscored: Story = { args: { score: undefined } };

/** One target is missing; the score still comes from the other one. */
export const MissingTarget: Story = {
  args: {
    completion: { percent: 70, missingTargets: ['Light Cone'], noTargetSet: false, parts: [] },
  },
};

/** No target at all: the marker takes the gear score's place. */
export const NoTarget: Story = {
  args: {
    completion: {
      percent: 50,
      missingTargets: ['Light Cone', 'relic'],
      noTargetSet: true,
      parts: [],
    },
    score: -1,
  },
};

/** A target is set but nothing is equipped, so there is no gear row. */
export const NothingEquipped: Story = { args: { score: -1 } };
