import { Link, useNavigate } from 'react-router';
import type { Session } from '@supabase/supabase-js';
import { GAMES, type Game } from '@/lib/games';
import { useGrindDashboard, type DashboardGameState } from '@/hooks/useGrindDashboard';
import type { DashboardLoader } from '@/services/dashboardLoad';
import { entityLink, priorityLink } from '@/hooks/useDeepLink';
import { buildGrindBrief, buildPriority } from '@/utils/buildPriority';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { AuthGate } from '@/components/AuthGate';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import { FreshnessBar } from '@/components/FreshnessBar';
import './DashboardPage.css';

/** Route of the Grind Dashboard; signing in from it returns here. */
export const DASHBOARD_PATH = '/dashboard';

/** Games with a Grind Brief, in registry order. Module-level so its identity is stable. */
const BRIEF_GAMES: readonly Game[] = GAMES.filter((game) => game.brief);

interface DashboardPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  /** Starts Google sign-in, returning to the given path. */
  signInWithGoogle: (path: string) => void;
  /** Games to show; defaults to every game with a brief source (tests and stories narrow it). */
  games?: readonly Game[];
  /** The combined load; defaults to the real one (tests and stories replace it). */
  load?: DashboardLoader;
}

/**
 * Grind Dashboard (`shared-grind-dashboard`): every roster-modality game's
 * Grind Brief on one page, in `GAMES` order, for a quick daily check on a
 * phone or a computer. Read-only; a row opens the game page on that entity.
 * The games load with one request, so they fail together and Retry reloads
 * them all.
 */
export function DashboardPage({
  session,
  isAuthLoading,
  signInWithGoogle,
  games = BRIEF_GAMES,
  load,
}: DashboardPageProps) {
  const { states, retry, userId } = useGrindDashboard(session, games, isAuthLoading, load);

  if (isAuthLoading) return <LoadingState label="Checking sign-in…" />;

  return (
    <main className="main-content dashboard">
      <header className="dashboard-header">
        <h1 className="dashboard-title">Dashboard</h1>
        <p className="dashboard-subtitle">Who to farm for next, across every game.</p>
      </header>
      {userId ? (
        <div className="dashboard-games">
          {games.map((game) => (
            <DashboardGame
              key={game.id}
              game={game}
              state={states[game.id] ?? { status: 'loading' }}
              onRetry={retry}
            />
          ))}
        </div>
      ) : (
        <AuthGate onSignIn={() => signInWithGoogle(DASHBOARD_PATH)} />
      )}
    </main>
  );
}

interface DashboardGameProps {
  game: Game;
  state: DashboardGameState;
  onRetry: () => void;
}

function DashboardGame({ game, state, onRetry }: DashboardGameProps) {
  const navigate = useNavigate();
  const heading = (
    <Link to={game.path} className="dashboard-game-link">
      <img className="dashboard-game-icon" src={game.icon} alt="" />
      {game.name}
    </Link>
  );

  // Shown only while the game is not fresh, so a fresh section keeps its spacing.
  const freshnessLine = state.status === 'ready' && state.freshness.status !== 'fresh' && (
    <FreshnessBar freshness={state.freshness} onRetry={onRetry} />
  );

  if (state.status === 'ready') {
    const { source, entities, parties } = state;
    if (buildGrindBrief(buildPriority(parties, entities, source.config.rules)).length > 0) {
      return (
        <div className="dashboard-game">
          {/* A cached copy's rows wait for fresh data before they navigate. */}
          <div className="dashboard-brief" inert={state.freshness.status !== 'fresh'}>
            <GrindBrief
              title={heading}
              config={source.config}
              parties={parties}
              entities={entities}
              onOpenEntity={(entity) => navigate(entityLink(game.path, entity.id))}
              onOpenPriority={() => navigate(priorityLink(game.path))}
            />
          </div>
          {freshnessLine}
        </div>
      );
    }
  }

  return (
    <section className="dashboard-game dashboard-game-quiet" aria-label={game.name}>
      <h2 className="grind-brief-title">{heading}</h2>
      {state.status === 'loading' && <LoadingState label="Loading…" />}
      {state.status === 'error' && (
        <ErrorState message={`Couldn't load ${game.name}.`} onRetry={onRetry} />
      )}
      {state.status === 'ready' && <p className="dashboard-idle">Nothing to farm</p>}
      {freshnessLine}
    </section>
  );
}
