import { describe, it, expect, beforeEach } from 'vitest';
import { peekPersistedUserId, persistedSessionKey } from '@/lib/persistedSession';

const URL_ = 'https://abcdefgh.supabase.co';

describe('persistedSession', () => {
  beforeEach(() => localStorage.clear());

  it('derives the supabase-js default storage key from the project URL', () => {
    // Pinned: a supabase-js upgrade that changes this format must fail here.
    expect(persistedSessionKey(URL_)).toBe('sb-abcdefgh-auth-token');
    expect(persistedSessionKey('')).toBeNull();
    expect(persistedSessionKey('not a url')).toBeNull();
  });

  it('reads the persisted user id', () => {
    localStorage.setItem('sb-abcdefgh-auth-token', JSON.stringify({ user: { id: 'u-1' } }));
    expect(peekPersistedUserId(URL_)).toBe('u-1');
  });

  it('returns null without an entry, on bad JSON, or without a user', () => {
    expect(peekPersistedUserId(URL_)).toBeNull();
    localStorage.setItem('sb-abcdefgh-auth-token', '{bad');
    expect(peekPersistedUserId(URL_)).toBeNull();
    localStorage.setItem('sb-abcdefgh-auth-token', JSON.stringify({ access_token: 'x' }));
    expect(peekPersistedUserId(URL_)).toBeNull();
    localStorage.setItem('sb-abcdefgh-auth-token', JSON.stringify({ user: { id: 7 } }));
    expect(peekPersistedUserId(URL_)).toBeNull();
  });
});
