# Spec Delta

## MODIFIED Requirements

### Requirement: Sign out

The system SHALL allow an authenticated user to end their session. Ending the session, or an auth check that settles signed out or fails, SHALL also remove every load-cache entry from browser storage.

#### Scenario: Sign out

- **WHEN** authenticated user triggers sign-out
- **THEN** Supabase session is cleared and session state becomes null

#### Scenario: Sign out clears the load cache

- **WHEN** the session ends, in this tab or another, or the auth check settles signed out
- **THEN** browser storage holds no load-cache entries
