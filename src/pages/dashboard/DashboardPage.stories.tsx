import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MemoryRouter } from 'react-router';
import { DashboardPage } from './DashboardPage';
import type { Session } from '@supabase/supabase-js';
import { dashGame, dashLoader, dashParty, dashUnit } from '@/test/dashboard';
import type { DashboardLoader } from '@/services/dashboardLoad';

const busy = dashGame('hsr', 'Honkai Star Rail');
const quiet = dashGame('zzz', 'Zenless Zone Zero');
const empty = dashGame('ae', 'Arknights: Endfield');

const loaded = dashLoader({
  hsr: {
    entities: [
      dashUnit('kafka', { level: 70, score: 50 }),
      dashUnit('robin', { score: 40 }),
      dashUnit('march', { level: 20 }),
    ],
    parties: [dashParty('Abyss', 'S+', ['kafka', 'robin', 'march'])],
  },
  zzz: { entities: [dashUnit('ellen')], parties: [dashParty('Shiyu', 'S', ['ellen'])] },
});
const pending: DashboardLoader = () => new Promise(() => {});
const failing: DashboardLoader = () => Promise.reject(new Error('down'));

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
    games: [busy, quiet, empty],
    load: loaded,
  },
} satisfies Meta<typeof DashboardPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One game with rows and two with nothing to farm, all from one combined load. */
export const Loaded: Story = {};

/** The combined load is still running and nothing is cached. */
export const Loading: Story = { args: { load: pending } };

/** The combined load failed and nothing is cached: every game offers Retry, which reloads them all. */
export const Failed: Story = { args: { load: failing } };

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
});

/**
 * Load Cache copy on screen (`shared-load-cache`) while the combined load
 * runs: read-only until fresh rows arrive. The uncached game shows its loader.
 */
export const CachedRefreshing: Story = { args: { games: [cachedBusy, quiet], load: pending } };

/**
 * The combined load failed: the cached game keeps its copy with Retry on its
 * freshness line, the uncached one shows an error. Either Retry reloads both.
 */
export const CachedRefreshFailed: Story = { args: { games: [cachedBusy, quiet], load: failing } };
