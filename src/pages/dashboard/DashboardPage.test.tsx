import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { renderWithProviders, defaultMockSession } from '@/test/utils';
import { dashGame, dashParty, dashUnit } from '@/test/dashboard';
import type { Game } from '@/lib/games';

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

function renderDashboard(
  games: readonly Game[],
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
          />
        }
      />
      <Route path="*" element={<Where />} />
    </Routes>,
    { route: '/dashboard' },
  );
  return { ...utils, signIn };
}

const hsr = dashGame('hsr', 'Honkai Star Rail', {
  loadRoster: async () => [
    dashUnit('kafka', { level: 70 }),
    dashUnit('robin', { score: 40 }),
    dashUnit('march', { level: 20 }),
    dashUnit('pela', { level: 30 }),
  ],
  loadParties: async () => [dashParty('Abyss', 'S+', ['kafka', 'robin', 'march', 'pela', 'gone'])],
});

describe('DashboardPage', () => {
  it('shows a loading state while sign-in is being checked, and requests nothing', () => {
    const loadRoster = vi.fn(async () => []);
    renderDashboard([dashGame('hsr', 'HSR', { loadRoster })], null as never, true);
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in…');
    expect(screen.queryByRole('button', { name: /sign in with google/i })).not.toBeInTheDocument();
    expect(loadRoster).not.toHaveBeenCalled();
  });

  it('shows the sign-in prompt when signed out and returns to the dashboard', async () => {
    const loadRoster = vi.fn(async () => []);
    const { user, signIn } = renderDashboard(
      [dashGame('hsr', 'HSR', { loadRoster })],
      null as never,
    );
    await user.click(screen.getByRole('button', { name: /sign in with google/i }));
    expect(signIn).toHaveBeenCalledWith('/dashboard');
    expect(loadRoster).not.toHaveBeenCalled();
  });

  it('shows each game its top three brief rows, ignoring stale members', async () => {
    renderDashboard([hsr]);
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
    const { user } = renderDashboard([hsr]);
    await user.click(await screen.findByRole('button', { name: /Kafka/ }));
    expect(screen.getByTestId('where')).toHaveTextContent('/hsr?open=kafka');
  });

  it('opens the game Priority view from All priorities', async () => {
    const { user } = renderDashboard([hsr]);
    await user.click(await screen.findByRole('button', { name: 'All priorities' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/hsr?view=priority');
  });

  it('names a game with nothing to farm, keeps a failing game to its own section, and retries it', async () => {
    const quiet = dashGame('zzz', 'Zenless Zone Zero', {
      loadRoster: async () => [dashUnit('ellen')],
    });
    const broken = dashGame('ae', 'Arknights: Endfield', {
      loadParties: vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([]),
    });
    renderDashboard([hsr, quiet, broken]);
    const zzz = screen.getByRole('region', { name: 'Zenless Zone Zero' });
    expect(await within(zzz).findByText('Nothing to farm')).toBeInTheDocument();
    const ae = screen.getByRole('region', { name: 'Arknights: Endfield' });
    expect(await within(ae).findByRole('alert')).toHaveTextContent(
      "Couldn't load Arknights: Endfield.",
    );
    expect(await screen.findByRole('region', { name: 'Honkai Star Rail' })).toBeInTheDocument();

    fireEvent.click(within(ae).getByRole('button', { name: 'Retry' }));
    expect(await within(ae).findByText('Nothing to farm')).toBeInTheDocument();
    expect(within(ae).queryByRole('alert')).toBeNull();
  });

  describe('Load Cache', () => {
    const units = [dashUnit('kafka', { level: 70 }), dashUnit('march', { level: 20 })];
    const parties = [dashParty('Abyss', 'S+', ['kafka', 'march'])];
    const cachedHsr = (over = {}) =>
      dashGame('hsr', 'Honkai Star Rail', {
        readCachedRoster: () => ({ data: units, at: Date.now() - 3 * 60_000 }),
        readCachedParties: () => ({ data: parties, at: Date.now() - 3 * 60_000 }),
        loadRoster: () => new Promise(() => {}),
        loadParties: async () => parties,
        ...over,
      });

    it('paints the cached brief read-only, with its freshness line, before fresh rows arrive', async () => {
      renderDashboard([cachedHsr()]);
      const row = await screen.findByRole('button', { name: /Kafka/ });
      expect(row.closest('.dashboard-brief')).toHaveAttribute('inert');
      const line = document.querySelector('.dashboard-game .freshness-bar');
      expect(line).toHaveTextContent('Updated 3 m ago');
      expect(line).toHaveTextContent('Refreshing…');
    });

    it('becomes interactive with no freshness line once fresh', async () => {
      renderDashboard([cachedHsr({ loadRoster: async () => units })]);
      await screen.findByRole('button', { name: /Kafka/ });
      await vi.waitFor(() =>
        expect(document.querySelector('.dashboard-brief')).not.toHaveAttribute('inert'),
      );
      expect(document.querySelector('.freshness-bar')).toBeNull();
    });

    it('keeps the cached brief when the refresh fails, and Retry reloads that game', async () => {
      const loadRoster = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(units);
      const { user } = renderDashboard([cachedHsr({ loadRoster })]);
      const retry = await screen.findByRole('button', { name: 'Retry' });
      expect(document.querySelector('.freshness-bar')).toHaveTextContent("Couldn't refresh");
      expect(screen.getByRole('button', { name: /Kafka/ })).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      await user.click(retry);
      await vi.waitFor(() => expect(document.querySelector('.freshness-bar')).toBeNull());
      expect(loadRoster).toHaveBeenCalledTimes(2);
    });

    it('waits for the sign-in check before reading the cache', () => {
      const readCachedRoster = vi.fn(() => ({ data: units, at: Date.now() }));
      renderDashboard([cachedHsr({ readCachedRoster })], defaultMockSession, true);
      expect(screen.getByText('Checking sign-in…')).toBeInTheDocument();
      expect(readCachedRoster).not.toHaveBeenCalled();
    });
  });
});
