## Purpose

Authentication for the game tracker. Google OAuth via Supabase. Covers sign-in, sign-out, session lifecycle, and auth-gating of protected content.

## Requirements

### Requirement: Sign in with Google

The system SHALL authenticate users via Google OAuth through Supabase. Sign-in redirects back to the originating path when a redirect target is provided.

#### Scenario: Sign in from root

- **WHEN** user clicks "Sign In with Google" with no redirect target
- **THEN** system initiates Google OAuth and redirects back to the app origin on completion

#### Scenario: Sign in with redirect target

- **WHEN** user clicks "Sign In with Google" and a redirect path is supplied
- **THEN** system initiates Google OAuth and redirects to `{origin}{redirectPath}` on completion

### Requirement: Sign out

The system SHALL allow an authenticated user to end their session. Ending the session, or an auth check that settles signed out or fails, SHALL also remove every load-cache entry from browser storage.

#### Scenario: Sign out

- **WHEN** authenticated user triggers sign-out
- **THEN** Supabase session is cleared and session state becomes null

#### Scenario: Sign out clears the load cache

- **WHEN** the session ends, in this tab or another, or the auth check settles signed out
- **THEN** browser storage holds no load-cache entries

### Requirement: Session persistence across tabs

The system SHALL detect and reflect session changes across browser tabs without requiring a page reload.

#### Scenario: Session change in another tab

- **WHEN** user signs in or out in a different browser tab
- **THEN** current tab updates session state to match within the same browser session

### Requirement: Auth loading state

The system SHALL expose an auth-loading flag that is true until the initial session check settles, preventing premature auth-gated renders. A rejected session check SHALL settle as signed-out and tell the user, never leave the app loading indefinitely.

#### Scenario: Initial load

- **WHEN** app mounts
- **THEN** `isAuthLoading` is true until `supabase.auth.getSession()` settles

#### Scenario: Session resolved

- **WHEN** session check completes (with or without a session)
- **THEN** `isAuthLoading` becomes false

#### Scenario: Session check rejects

- **WHEN** `supabase.auth.getSession()` rejects
- **THEN** `session` is null, `isAuthLoading` becomes false, and an error toast ("Couldn't check your sign-in. Please reload.") is shown

### Requirement: Auth gate for unauthenticated users

The system SHALL render an auth gate prompt in place of protected content when no session is present and auth loading is complete.

#### Scenario: Unauthenticated access to protected content

- **WHEN** user is not authenticated and `isAuthLoading` is false
- **THEN** `AuthGate` component is rendered with a "Sign In with Google" button

#### Scenario: Authenticated access

- **WHEN** user has an active session
- **THEN** protected content is rendered instead of the auth gate
