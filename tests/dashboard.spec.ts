import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

test.describe('Grind Dashboard', () => {
  test('signed out, /dashboard shows the sign-in prompt under its heading', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(
      page.locator('main').getByRole('button', { name: /sign in with google/i }),
    ).toBeVisible();
  });

  test('fits a phone-width viewport without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

/**
 * Load Cache (`shared-load-cache`) against a stubbed Supabase: a fake persisted
 * session is seeded and every request to the Supabase origin is fulfilled
 * here, so nothing reaches a real backend. The first visit fills the cache;
 * the second holds every REST response to check the cached paint.
 */
test.describe('Grind Dashboard Load Cache', () => {
  const supabaseUrl = readSupabaseUrl();
  test.skip(!supabaseUrl, 'VITE_SUPABASE_URL is unset, so the app has no Supabase client');
  const origin = supabaseUrl ? new URL(supabaseUrl).origin : '';
  const storageKey = supabaseUrl
    ? `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`
    : '';

  const user = {
    id: 'e2e-user',
    email: 'e2e@example.test',
    aud: 'authenticated',
    role: 'authenticated',
  };
  const session = {
    access_token: 'e2e-access-token',
    refresh_token: 'e2e-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  };
  const acheron = {
    id: 'row-acheron',
    character_id: 'acheron',
    level: 20,
    traces_attained: false,
    use_alt_portrait: false,
    is_favorited: false,
    light_cone_id: null,
    light_cone_level: 1,
    light_cone_superimposition: 1,
    light_cone_preferences: [],
    deleted_at: null,
  };
  const party = {
    id: 'party-1',
    profile_id: user.id,
    name: 'Abyss',
    notes: null,
    created_at: '2026-01-01T00:00:00Z',
    tier: 'S+',
    is_favorited: false,
    hsr_party_members: [{ character_id: 'acheron', slot_index: 0 }],
  };

  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  };

  const rowsOf = (table: string) =>
    table === 'hsr_tracked_characters' ? [acheron] : table === 'hsr_parties' ? [party] : [];

  /**
   * Stubs Supabase. REST responses wait for `gate` when one is set. The
   * dashboard's combined load (`load_game_rows`) is answered from the tables
   * it asks for; its first `dropCombined` calls get no response at all.
   */
  async function stubSupabase(page: Page, gate?: Promise<void>, dropCombined = 0) {
    let dropped = 0;
    await page.route(`${origin}/**`, async (route) => {
      const request = route.request();
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      const path = new URL(request.url()).pathname;
      if (path === '/rest/v1/rpc/load_game_rows') {
        if (dropped < dropCombined) {
          dropped += 1;
          return route.abort('connectionfailed');
        }
        if (gate) await gate;
        const queries = (request.postDataJSON() as { p_queries: { table: string }[] }).p_queries;
        const rows = Object.fromEntries(queries.map((q) => [q.table, rowsOf(q.table)]));
        return route.fulfill({ json: rows, headers: cors }).catch(() => {});
      }
      if (path.startsWith('/rest/v1/')) {
        if (gate) await gate;
        const rows = rowsOf(path.slice('/rest/v1/'.length));
        return route.fulfill({ json: rows, headers: cors }).catch(() => {});
      }
      if (path.startsWith('/auth/v1/user')) return route.fulfill({ json: user, headers: cors });
      return route.fulfill({ status: 204, headers: cors });
    });
  }

  /** Every data request (`/rest/v1/`, preflights excluded) the page sends from now on. */
  function dataRequests(page: Page): string[] {
    const seen: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (
        url.origin === origin &&
        url.pathname.startsWith('/rest/v1/') &&
        request.method() !== 'OPTIONS'
      ) {
        seen.push(url.pathname);
      }
    });
    return seen;
  }

  async function signIn(page: Page) {
    await page.addInitScript(
      ([key, value]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      },
      [storageKey, JSON.stringify(session)] as const,
    );
  }

  const cacheKeys = (page: Page) =>
    page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gt-cache:')));

  test('paints cached briefs read-only before the refetch lands', async ({ page }) => {
    await signIn(page);
    await stubSupabase(page);
    await page.goto('/dashboard');
    const acheronRow = page.getByRole('button', { name: /Acheron/ });
    await expect(acheronRow).toBeVisible();
    await expect.poll(() => cacheKeys(page)).not.toHaveLength(0);

    // Second visit: every REST response is held until released.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await stubSupabase(page, gate);
    await page.reload();

    const section = page.getByRole('region', { name: 'Honkai Star Rail' });
    // The freshness line sits beside the brief's region, in the game's block.
    const block = page.locator('.dashboard-game').filter({ has: section });
    await expect(section.getByRole('button', { name: /Acheron/ })).toBeVisible();
    await expect(block.locator('.freshness-bar')).toContainText('Refreshing…');
    await expect(block.locator('.dashboard-brief')).toHaveAttribute('inert', '');

    release();
    await expect(block.locator('.freshness-bar')).toHaveCount(0);
    await expect(block.locator('.dashboard-brief')).not.toHaveAttribute('inert', '');
    await section.getByRole('button', { name: /Acheron/ }).click();
    await expect(page).toHaveURL(/\/honkai-star-rail\?open=acheron$/);
  });

  test('starts the queries at boot, before the dashboard page has mounted', async ({ page }) => {
    await signIn(page);
    // The combined load's response is held until the page has mounted, so the
    // page's own load overlaps the warm-up's request.
    let releaseRows!: () => void;
    await stubSupabase(page, new Promise<void>((resolve) => (releaseRows = resolve)));
    // Hold the dashboard page's own module, so only the boot warm-up can
    // send a query before the page mounts.
    let releasePage!: () => void;
    const pageHeld = new Promise<void>((resolve) => (releasePage = resolve));
    await page.route('**/src/pages/dashboard/DashboardPage.tsx*', async (route) => {
      await pageHeld;
      await route.continue();
    });
    const requests = dataRequests(page);
    const firstQuery = page.waitForRequest(
      (request) =>
        request.url() === `${origin}/rest/v1/rpc/load_game_rows` && request.method() === 'POST',
    );
    await page.goto('/dashboard', { waitUntil: 'commit' });

    await firstQuery;
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toHaveCount(0);
    releasePage();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('status').first()).toBeVisible();
    releaseRows();
    await expect(page.getByRole('button', { name: /Acheron/ })).toBeVisible();
    // The dashboard's own load joined the warm-up's request: one in all.
    expect(requests).toEqual(['/rest/v1/rpc/load_game_rows']);
  });

  test('loads every game with one request, and a game page then paints from it', async ({
    page,
  }) => {
    await signIn(page);
    await stubSupabase(page);
    const requests = dataRequests(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Acheron/ })).toBeVisible();
    await expect(page.locator('.freshness-bar')).toHaveCount(0);
    expect(requests).toEqual(['/rest/v1/rpc/load_game_rows']);

    // Hold every response: the HSR page can only show what the dashboard's load cached.
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await stubSupabase(page, new Promise<void>(() => {}));
    await page.getByRole('region', { name: 'Honkai Star Rail' }).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/honkai-star-rail$/);
    await expect(page.locator('.freshness-bar')).toContainText('Refreshing…');
    await expect(page.getByText('Acheron').first()).toBeVisible();
  });

  test('retries once when the load gets no response', async ({ page }) => {
    await signIn(page);
    await stubSupabase(page, undefined, 1);
    const requests = dataRequests(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Acheron/ })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(requests).toEqual(['/rest/v1/rpc/load_game_rows', '/rest/v1/rpc/load_game_rows']);
  });

  test('an expired session that cannot refresh never shows the cached copy', async ({ page }) => {
    await signIn(page);
    await stubSupabase(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Acheron/ })).toBeVisible();
    await expect.poll(() => cacheKeys(page)).not.toHaveLength(0);

    // Expire the stored session and make its refresh fail, as after a
    // sign-out elsewhere followed by a long idle on this device.
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
      storageKey,
      JSON.stringify({ ...session, expires_at: 1 }),
    ] as const);
    await page.route(`${origin}/auth/v1/token**`, (route) =>
      route.fulfill({
        status: 400,
        json: { error: 'invalid_grant', error_description: 'Refresh Token Not Found' },
        headers: cors,
      }),
    );
    // Record whether the cached row is ever rendered, not just at the end.
    await page.addInitScript(() => {
      const w = window as unknown as { sawCached: boolean };
      w.sawCached = false;
      new MutationObserver(() => {
        if (document.body?.textContent?.includes('Acheron')) w.sawCached = true;
      }).observe(document, { subtree: true, childList: true, characterData: true });
    });
    await page.reload();

    await expect(
      page.locator('main').getByRole('button', { name: /sign in with google/i }),
    ).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { sawCached: boolean }).sawCached)).toBe(
      false,
    );
    await expect.poll(() => cacheKeys(page)).toHaveLength(0);
  });

  test('signing out clears every cached entry', async ({ page }) => {
    await signIn(page);
    await stubSupabase(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Acheron/ })).toBeVisible();
    await expect.poll(() => cacheKeys(page)).not.toHaveLength(0);

    await page.getByRole('button', { name: /sign out/i }).click();
    await expect.poll(() => cacheKeys(page)).toHaveLength(0);
  });
});

/** The Supabase URL the dev server was built with: the env, else `.env.local`. */
function readSupabaseUrl(): string | null {
  if (process.env.VITE_SUPABASE_URL) return process.env.VITE_SUPABASE_URL;
  try {
    const env = readFileSync('.env.local', 'utf8');
    return (
      env
        .match(/^VITE_SUPABASE_URL=(.+)$/m)?.[1]
        ?.trim()
        .replace(/^["']|["']$/g, '') || null
    );
  } catch {
    return null;
  }
}
