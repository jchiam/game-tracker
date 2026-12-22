import { useEffect, useState } from 'react';
import { formatAge, type Freshness } from '@/lib/freshness';
import './FreshnessBar.css';

/** How often the age re-renders while the line is visible. */
const TICK_MS = 30_000;

interface FreshnessBarProps {
  freshness: Freshness;
  /** Refetch after a failed refresh. */
  onRetry: () => void;
}

/**
 * The freshness line (`shared-load-cache`): shown while a view paints its Load
 * Cache copy — its age and "Refreshing…", or "Couldn't refresh" with Retry when
 * the refetch failed. Renders nothing once the view is fresh. A polite live
 * region, so the change is announced without interrupting.
 */
export function FreshnessBar({ freshness, onRetry }: FreshnessBarProps) {
  const [now, setNow] = useState(() => Date.now());
  const visible = freshness.status !== 'fresh';

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [visible]);

  return (
    <div className="freshness-bar" aria-live="polite" aria-atomic="true">
      {visible && (
        <>
          {freshness.updatedAt !== null && (
            <span className="freshness-age">Updated {formatAge(now - freshness.updatedAt)}</span>
          )}
          {freshness.status === 'cached' ? (
            <span className="freshness-state">Refreshing…</span>
          ) : (
            <>
              <span className="freshness-state freshness-failed">Couldn&apos;t refresh</span>
              <button type="button" className="freshness-retry" onClick={onRetry}>
                Retry
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
