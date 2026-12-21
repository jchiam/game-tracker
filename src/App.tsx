import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router';
import './App.css';
import { Navbar } from '@/components/Navbar';
import { ToastContainer } from '@/components/ToastContainer';
import { SelectionPage } from '@/pages/SelectionPage';
import { LoadingState } from '@/components/LoadingState';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { useAuth } from '@/hooks/useAuth';
import { GAMES } from '@/lib/games';

const DashboardPage = lazy(() =>
  import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);

function App() {
  const { session, isAuthLoading, signInWithGoogle, signOut } = useAuth();

  return (
    <div className="layout">
      <Navbar userEmail={session?.user?.email} onSignIn={signInWithGoogle} onSignOut={signOut} />
      <ToastContainer />
      <RouteErrorBoundary>
        <Suspense fallback={<LoadingState label="Loading…" />}>
          <Routes>
            <Route
              path="/"
              element={
                <SelectionPage
                  session={session}
                  isAuthLoading={isAuthLoading}
                  signInWithGoogle={signInWithGoogle}
                />
              }
            />
            <Route
              path="/dashboard"
              element={
                <DashboardPage
                  session={session}
                  isAuthLoading={isAuthLoading}
                  signInWithGoogle={signInWithGoogle}
                />
              }
            />
            {GAMES.map((game) => (
              <Route
                key={game.id}
                path={game.path}
                element={
                  <game.Page
                    session={session}
                    isAuthLoading={isAuthLoading}
                    onSignIn={signInWithGoogle}
                  />
                }
              />
            ))}
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </div>
  );
}

export default App;
