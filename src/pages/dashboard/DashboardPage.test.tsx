import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { renderWithProviders, defaultMockSession } from '@/test/utils';
import { dashGame, dashLoader, dashParty, dashUnit } from '@/test/dashboard';
import type { DashboardLoader } from '@/services/dashboardLoad';
import type { Game } from '@/lib/games';

// The hook imports the real combined load, whose module builds the Supabase
// client at import; every test here passes its own loader instead.
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

function renderDashboard(
  games: readonly Game[],
  load: DashboardLoader = dashLoader(),
  session = defaultMockSession,
  isAuthLoading = false,
) {
  const signIn = vi.fn();
  const utils = renderWithProviders(
    <Routes>
      <Route
        path="/dashboard"
        element={
          <DashboardPage
            session={session}
            isAuthLoading={isAuthLoading}
            signInWithGoogle={signIn}
            games={games}
            load={load}
          />
        }
      />
      <Route path="*" element={<Where />} />
    </Routes>,
    { route: '/dashboard' },
  );
  return { ...utils, signIn };
}

const hsr = dashGame('hsr', 'Honkai Star Rail');
const hsrRows = {
  entities: [
    dashUnit('kafka', { level: 70 }),
    dashUnit('robin', { score: 40 }),
    dashUnit('march', { level: 20 }),
    dashUnit('pela', { level: 30 }),
  ],
  parties: [dashParty('Abyss', 'S+', ['kafka', 'robin', 'march', 'pela', 'gone'])],
};
const loadHsr = dashLoader({ hsr: hsrRows });

describe('DashboardPage', () => {
  it('shows a loading state while sign-in is being checked, and requests nothing', () => {
    const load = vi.fn(dashLoader());
    renderDashboard([hsr], load, null as never, true);
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in…');
    expect(screen.queryByRole('button', { name: /sign in with google/i })).not.toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();
  });

  it('shows the sign-in prompt when signed out and returns to the dashboard', async () => {
    const load = vi.fn(dashLoader());
    const { user, signIn } = renderDashboard([hsr], load, null as never);
    await user.click(screen.getByRole('button', { name: /sign in with google/i }));
    expect(signIn).toHaveBeenCalledWith('/dashboard');
    expect(load).not.toHaveBeenCalled();
  });

  it('loads every game with one request', async () => {
    const load = vi.fn(loadHsr);
    renderDashboard([hsr, dashGame('zzz', 'Zenless Zone Zero')], load);
    await screen.findAllByRole('listitem');
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0][1]).toHaveLength(2);
  });

  it('shows each game its top three brief rows, ignoring stale members', async () => {
    renderDashboard([hsr], loadHsr);
    // The section is named the same while loading; wait for its rows.
    await screen.findAllByRole('listitem');
    const section = screen.getByRole('region', { name: 'Honkai Star Rail' });
    const names = within(section)
      .getAllByRole('listitem')
      .map((b) => b.querySelector('.priority-name')?.textContent);
    // Finite work first (name order), so score-only Robin is fourth and dropped.
    expect(names).toEqual(['Kafka', 'March', 'Pela']);
    expect(within(section).getByRole('link', { name: 'Honkai Star Rail' })).toHaveAttribute(
      'href',
      '/hsr',
    );
  });

  it('opens the entity on its game page', async () => {
    const { user } = renderDashboard([hsr], loadHsr);
    await user.click(await screen.findByRole('button', { name: /Kafka/ }));
    expect(screen.getByTestId('where')).toHaveTextContent('/hsr?open=kafka');
  });

  it('opens the game Priority view from All priorities', async () => {
    const { user } = renderDashboard([hsr], loadHsr);
    await user.click(await screen.findByRole('button', { name: 'All priorities' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/hsr?view=priority');
  });

  it('names a game with nothing to farm', async () => {
    const quiet = dashGame('zzz', 'Zenless Zone Zero');
    renderDashboard(
      [hsr, quiet],
      dashLoader({ hsr: hsrRows, zzz: { entities: [dashUnit('ellen')] } }),
    );
    const zzz = screen.getByRole('region', { name: 'Zenless Zone Zero' });
    expect(await within(zzz).findByText('Nothing to farm')).toBeInTheDocument();
  });

  it('shows every game an error when the load fails, and Retry on any reloads them all', async () => {
    const load = vi
      .fn<DashboardLoader>()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(loadHsr);
    renderDashboard([hsr, dashGame('ae', 'Arknights: Endfield')], load);
    const ae = screen.getByRole('region', { name: 'Arknights: Endfield' });
    expect(await within(ae).findByRole('alert')).toHaveTextContent(
      "Couldn't load Arknights: Endfield.",
    );
    expect(
      within(screen.getByRole('region', { name: 'Honkai Star Rail' })).getByRole('alert'),
    ).toHaveTextContent("Couldn't load Honkai Star Rail.");

    fireEvent.click(within(ae).getByRole('button', { name: 'Retry' }));
    expect(await within(ae).findByText('Nothing to farm')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Kafka/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  describe('Load Cache', () => {
    const units = [dashUnit('kafka', { level: 70 }), dashUnit('march', { level: 20 })];
    const parties = [dashParty('Abyss', 'S+', ['kafka', 'march'])];
    const fresh = dashLoader({ hsr: { entities: units, parties } });
    const pending: DashboardLoader = () => new Promise(() => {});
    const cachedHsr = (over = {}) =>
      dashGame('hsr', 'Honkai Star Rail', {
        readCachedRoster: () => ({ data: units, at: Date.now() - 3 * 60_000 }),
        readCachedParties: () => ({ data: parties, at: Date.now() - 3 * 60_000 }),
        ...over,
      });

    it('paints the cached brief read-only, with its freshness line, before fresh rows arrive', async () => {
      renderDashboard([cachedHsr()], pending);
      const row = await screen.findByRole('button', { name: /Kafka/ });
      expect(row.closest('.dashboard-brief')).toHaveAttribute('inert');
      const line = document.querySelector('.dashboard-game .freshness-bar');
      expect(line).toHaveTextContent('Updated 3 m ago');
      expect(line).toHaveTextContent('Refreshing…');
    });

    it('becomes interactive with no freshness line once fresh', async () => {
      renderDashboard([cachedHsr()], fresh);
      await screen.findByRole('button', { name: /Kafka/ });
      await vi.waitFor(() =>
        expect(document.querySelector('.dashboard-brief')).not.toHaveAttribute('inert'),
      );
      expect(document.querySelector('.freshness-bar')).toBeNull();
    });

    it('keeps the cached brief when the refresh fails, shows an uncached game its error, and Retry reloads both', async () => {
      const load = vi
        .fn<DashboardLoader>()
        .mockRejectedValueOnce(new Error('down'))
        .mockImplementation(fresh);
      const { user } = renderDashboard([cachedHsr(), dashGame('zzz', 'Zenless Zone Zero')], load);
      const zzz = screen.getByRole('region', { name: 'Zenless Zone Zero' });
      expect(await within(zzz).findByRole('alert')).toHaveTextContent(
        "Couldn't load Zenless Zone Zero.",
      );
      const line = document.querySelector('.freshness-bar') as HTMLElement;
      expect(line).toHaveTextContent("Couldn't refresh");
      expect(screen.getByRole('button', { name: /Kafka/ })).toBeInTheDocument();

      await user.click(within(line).getByRole('button', { name: 'Retry' }));
      await vi.waitFor(() => expect(document.querySelector('.freshness-bar')).toBeNull());
      expect(await within(zzz).findByText('Nothing to farm')).toBeInTheDocument();
      expect(load).toHaveBeenCalledTimes(2);
    });

    it('waits for the sign-in check before reading the cache', () => {
      const readCachedRoster = vi.fn(() => ({ data: units, at: Date.now() }));
      renderDashboard([cachedHsr({ readCachedRoster })], pending, defaultMockSession, true);
      expect(screen.getByText('Checking sign-in…')).toBeInTheDocument();
      expect(readCachedRoster).not.toHaveBeenCalled();
    });
  });
});
