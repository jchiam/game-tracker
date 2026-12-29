import type { Meta, StoryObj } from '@storybook/react-vite';
import { CompletionReadout } from './CompletionReadout';

const meta = {
  title: 'Components/CompletionReadout',
  component: CompletionReadout,
  tags: ['autodocs'],
  args: { completion: { percent: 92.5, missingTargets: [] } },
} satisfies Meta<typeof CompletionReadout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NearlyDone: Story = {};
export const Fresh: Story = { args: { completion: { percent: 0, missingTargets: [] } } };
export const Done: Story = { args: { completion: { percent: 100, missingTargets: [] } } };

/** The tooltip and accessible text name the targets that are not set. */
export const NoTarget: Story = {
  args: { completion: { percent: 50, missingTargets: ['relics', 'Light Cone'] } },
};
