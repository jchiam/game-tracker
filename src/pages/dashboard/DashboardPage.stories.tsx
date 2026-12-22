import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MemoryRouter } from 'react-router';
import { DashboardPage } from './DashboardPage';
import type { Session } from '@supabase/supabase-js';
import { dashGame, dashParty, dashUnit } from '@/test/dashboard';

const busy = dashGame('hsr', 'Honkai Star Rail', {
  loadRoster: async () => [
    dashUnit('kafka', { level: 70, score: 50 }),
    dashUnit('robin', { score: 40 }),
    dashUnit('march', { level: 20 }),
  ],
  loadParties: async () => [dashParty('Abyss', 'S+', ['kafka', 'robin', 'march'])],
});
const quiet = dashGame('zzz', 'Zenless Zone Zero', {
  loadRoster: async () => [dashUnit('ellen')],
  loadParties: async () => [dashParty('Shiyu', 'S', ['ellen'])],
});
const broken = dashGame('ae', 'Arknights: Endfield', {
  loadParties: () => Promise.reject(new Error('down')),
});
const loading = dashGame('n2e', 'Neverness to Everness', {
  loadRoster: () => new Promise(() => {}),
});

const meta = {
  title: 'Pages/DashboardPage',
  component: DashboardPage,
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/dashboard']}>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    session: { user: { id: 'mock-user-id' } } as unknown as Session,
    isAuthLoading: false,
    signInWithGoogle: fn(),
    games: [busy, quiet, broken, loading],
  },
} satisfies Meta<typeof DashboardPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One game with rows, one with nothing to farm, one failed, one still loading. */
export const Mixed: Story = {};

/** Phone width (375px). */
export const Phone: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
};

export const SignedOut: Story = { args: { session: null } };

const cachedAt = Date.now() - 3 * 60_000;
const cachedBusy = dashGame('hsr', 'Honkai Star Rail', {
  readCachedRoster: () => ({
    data: [dashUnit('kafka', { level: 70, score: 50 }), dashUnit('march', { level: 20 })],
    at: cachedAt,
  }),
  readCachedParties: () => ({ data: [dashParty('Abyss', 'S+', ['kafka', 'march'])], at: cachedAt }),
  loadRoster: () => new Promise(() => {}),
});
const cachedBroken = dashGame('ae', 'Arknights: Endfield', {
  readCachedRoster: () => ({ data: [dashUnit('perlica', { level: 40 })], at: cachedAt }),
  readCachedParties: () => ({ data: [dashParty('Squad', 'A', ['perlica'])], at: cachedAt }),
  loadParties: () => Promise.reject(new Error('down')),
});

/**
 * Load Cache copies on screen (`shared-load-cache`): one still refreshing, one
 * whose refresh failed. Both are read-only until fresh rows arrive.
 */
export const Cached: Story = { args: { games: [cachedBusy, cachedBroken] } };
