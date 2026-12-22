import { useEffect } from 'react';
import { useSearchParams } from 'react-router';

/** Query parameter naming a tracked entity to open on arrival. */
export const OPEN_PARAM = 'open';
/** Query parameter naming the view to show on arrival; only `priority` is read. */
export const VIEW_PARAM = 'view';

/** Game-page address that opens one tracked entity (used by the Grind Dashboard). */
export function entityLink(path: string, entityId: string): string {
  return `${path}?${new URLSearchParams({ [OPEN_PARAM]: entityId })}`;
}

/** Game-page address that lands on the Priority view. */
export function priorityLink(path: string): string {
  return `${path}?${new URLSearchParams({ [VIEW_PARAM]: 'priority' })}`;
}

interface DeepLinkOptions<E extends { id: string; name: string }> {
  /** True once the roster and parties have settled (loaded or failed). */
  ready: boolean;
  trackedEntities: E[];
  openEntity: (entity: E) => void;
  /** Shows the page's Priority view. */
  openPriority: () => void;
}

/**
 * Game-page deep link (`shared-grind-dashboard`): once the page's data has
 * settled, acts on `?open=<entity id>` (as a Grind Brief row would) or
 * `?view=priority`, then removes both from the address without a new history
 * entry, which is what stops it acting twice. An id naming no tracked entity
 * is dropped.
 */
export function useDeepLink<E extends { id: string; name: string }>({
  ready,
  trackedEntities,
  openEntity,
  openPriority,
}: DeepLinkOptions<E>) {
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    if (!ready) return;
    const openId = params.get(OPEN_PARAM);
    const view = params.get(VIEW_PARAM);
    if (openId === null && view === null) return;

    const entity = openId === null ? undefined : trackedEntities.find((e) => e.id === openId);
    if (entity) openEntity(entity);
    else if (view === 'priority') openPriority();

    const next = new URLSearchParams(params);
    next.delete(OPEN_PARAM);
    next.delete(VIEW_PARAM);
    setParams(next, { replace: true });
    // Keyed on the settled flag and the address only: the callbacks and the
    // roster change identity every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, params]);
}
