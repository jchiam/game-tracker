import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { Completion } from '@/utils/completion';
import { CompletionBreakdown } from './CompletionBreakdown';

const build = (
  ...parts: [label: string, earned: number, possible: number, hasTarget?: boolean][]
) =>
  ({
    percent: parts.reduce((sum, [, earned]) => sum + earned, 0),
    missingTargets: [],
    noTargetSet: false,
    parts: parts.map(([label, earned, possible, hasTarget = true]) => ({
      id: label,
      label,
      earned,
      possible,
      hasTarget,
    })),
  }) satisfies Completion;

const meta = {
  title: 'Components/CompletionBreakdown',
  component: CompletionBreakdown,
  tags: ['autodocs'],
  args: {
    completion: build(
      ['Level', 20, 20],
      ['Traces', 0, 20],
      ['Light Cone level', 10, 10],
      ['Light Cone match', 12.5, 12.5],
      ['Relic score', 30, 37.5],
    ),
    isOpen: true,
    onToggle: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '280px' }}>
        <Story />
      </div>
    ),
  ],
  render: function Controlled(args) {
    const [isOpen, setIsOpen] = useState(args.isOpen);
    return (
      <CompletionBreakdown
        {...args}
        isOpen={isOpen}
        onToggle={() => {
          setIsOpen((open) => !open);
          args.onToggle();
        }}
      />
    );
  },
} satisfies Meta<typeof CompletionBreakdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
export const Closed: Story = { args: { isOpen: false } };

/** The longest row: an unset target that is also the largest gap. */
export const NoTarget: Story = {
  args: {
    completion: build(
      ['Level', 25, 25],
      ['Abilities', 20, 20],
      ['Modules', 10, 10],
      ['Arc equipped', 5, 5],
      ['Arc level', 15, 15],
      ['Cartridge level', 10, 10],
      ['Cartridge score', 0, 15, false],
    ),
  },
};

/** Every part is full, so nothing is marked. */
export const Finished: Story = {
  args: { completion: build(['Level', 40, 40], ['Skills', 60, 60]) },
};
