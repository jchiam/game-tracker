import { Link } from 'react-router';
import { GameSwitcher } from './GameSwitcher';
import { prefetchAll } from '@/lib/prefetch';
import './Navbar.css';

interface NavbarProps {
  userEmail?: string;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Navbar({ userEmail, onSignIn, onSignOut }: NavbarProps) {
  return (
    <nav className="navbar">
      <div className="nav-left">
        <GameSwitcher />
        <Link to="/" className="nav-brand">
          <img src="/brand-logo.webp" alt="JC" className="brand-logo" />
          The JonZone Tracker
        </Link>
      </div>
      <div className="nav-auth">
        {userEmail ? (
          <>
            <Link
              to="/dashboard"
              className="nav-link"
              onPointerEnter={() => prefetchAll()}
              onFocus={() => prefetchAll()}
            >
              Dashboard
            </Link>
            <span className="user-email">{userEmail}</span>
            <button className="btn secondary-action" onClick={onSignOut}>
              Sign Out
            </button>
          </>
        ) : (
          <button className="btn primary-action" onClick={onSignIn}>
            Sign In with Google
          </button>
        )}
      </div>
    </nav>
  );
}
