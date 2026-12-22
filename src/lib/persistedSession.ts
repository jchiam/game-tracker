/**
 * The storage key supabase-js v2 persists the session under by default:
 * `sb-<project ref>-auth-token`, where the ref is the first DNS label of the
 * project URL. Null when the URL is missing or invalid.
 */
export function persistedSessionKey(
  supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL,
): string | null {
  if (!supabaseUrl) return null;
  try {
    const ref = new URL(supabaseUrl).hostname.split('.')[0];
    return ref ? `sb-${ref}-auth-token` : null;
  } catch {
    return null;
  }
}

/**
 * The user id of the session persisted by the previous visit, read
 * synchronously so a page can paint the Load Cache and start its fetches
 * before `getSession()` resolves (`shared-load-cache`). It is a hint, not
 * auth: every consumer drops what it loaded when the settled session names
 * another user or none. Null on any miss.
 */
export function peekPersistedUserId(
  supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL,
): string | null {
  const key = persistedSessionKey(supabaseUrl);
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const id: unknown = JSON.parse(raw)?.user?.id;
    return typeof id === 'string' && id !== '' ? id : null;
  } catch {
    return null;
  }
}
