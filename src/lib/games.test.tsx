import { describe, it, expect, afterEach, vi } from 'vitest';
import { Suspense } from 'react';
import { screen, cleanup } from '@testing-library/react';
import { GAMES } from '@/lib/games';
import { MODALITIES } from '@/lib/modalities';
import { renderWithProviders } from '@/test/utils';
import { createSupabaseMockFactory } from '@/test/mocks/supabase';

// Lazy pages import the real @/lib/supabase, whose createClient() throws in CI
// where no VITE_SUPABASE_* env exists — mock the module before any page loads.
vi.mock('@/lib/supabase', () => createSupabaseMockFactory());

describe('GAMES registry', () => {
  it('contains the nine trackers', () => {
    // Display order: personal priority first, HoYoverse pair adjacent — see the GAMES doc comment.
    expect(GAMES.map((g) => g.id)).toEqual([
      'hsr',
      'zzz',
      'r1999',
      'p5x',
      'ae',
      'n2e',
      'czn',
      'sp',
      'dgm',
    ]);
  });

  it('has unique ids and paths', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    expect(new Set(GAMES.map((g) => g.path)).size).toBe(GAMES.length);
  });

  it('every path is absolute and not the selection route', () => {
    for (const game of GAMES) {
      expect(game.path).toMatch(/^\/[a-z0-9-]+$/);
    }
  });

  it('every entry has complete metadata', () => {
    for (const game of GAMES) {
      expect(game.name).toBeTruthy();
      expect(game.developer).toBeTruthy();
      expect(game.description).toBeTruthy();
      expect(game.icon).toMatch(/^\/assets\//);
      expect(game.coverImage).toMatch(/^\/assets\//);
      expect(game.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(game.bgClass).toMatch(/^bg-.+-sel$/);
      expect(game.Page).toBeDefined();
    }
  });

  it('every entry references a registered modality', () => {
    const ids = new Set(MODALITIES.map((m) => m.id));
    for (const game of GAMES) {
      expect(ids.has(game.modality)).toBe(true);
    }
  });

  // Renders each lazy Page so the dynamic import() and its module mapper
  // actually execute — a typo in either would otherwise only surface at runtime.
  //
  // The import loads the page's whole module graph cold (the first page also
  // pays for the shared graph). With the machine under load that took up to
  // ~1.3s, past findBy's default 1s, and the test failed on the Suspense
  // fallback. Nothing in the app is timed here, so there is no state to wait
  // on instead: give the import room, and the test timeout more.
  const LAZY_IMPORT_TIMEOUT = 10_000;
  describe('lazy pages', () => {
    afterEach(() => cleanup());

    it.each(GAMES.map((game) => [game.id, game] as const))(
      '%s Page resolves and renders its auth gate',
      async (_id, game) => {
        renderWithProviders(
          <Suspense fallback={<div>chunk-loading</div>}>
            <game.Page session={null} isAuthLoading={false} onSignIn={vi.fn()} />
          </Suspense>,
        );
        expect(
          await screen.findByRole(
            'button',
            { name: /sign in with google/i },
            { timeout: LAZY_IMPORT_TIMEOUT },
          ),
        ).toBeInTheDocument();
      },
      LAZY_IMPORT_TIMEOUT + 5_000,
    );
  });
});
