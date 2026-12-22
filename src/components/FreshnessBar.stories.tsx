import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FreshnessBar } from './FreshnessBar';

const THREE_MIN_AGO = Date.now() - 3 * 60_000;

const meta = {
  title: 'Components/FreshnessBar',
  component: FreshnessBar,
  tags: ['autodocs'],
  args: { onRetry: fn() },
} satisfies Meta<typeof FreshnessBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Refreshing: Story = {
  args: { freshness: { status: 'cached', updatedAt: THREE_MIN_AGO } },
};

export const RefreshFailed: Story = {
  args: { freshness: { status: 'cached-error', updatedAt: THREE_MIN_AGO } },
};

export const Fresh: Story = {
  args: { freshness: { status: 'fresh', updatedAt: null } },
};
