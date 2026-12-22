import type { Session } from '@supabase/supabase-js';

/**
 * The user a view loads and shows data for (`shared-load-cache`): the
 * session's user once auth has settled, else null. A cached copy is never
 * shown for a session that auth has not confirmed; the boot-time warm-up
 * (`warmForPath`) starts the fetch earlier without showing anything.
 */
export function useLoadUserId(session: Session | null, isAuthLoading: boolean): string | null {
  return isAuthLoading ? null : (session?.user?.id ?? null);
}
