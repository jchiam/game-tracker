# Proposal

## Why

Each roster-modality game page answers "who do I farm for today" with its Grind
Brief, but only once that game is open. Checking eight games means opening eight
pages. A single page that shows every game's brief at once gives a quick daily
check on a phone or a computer.

## What Changes

- Add a **Grind Dashboard** at `/dashboard`: one section per roster-modality game, in
  `GAMES` order, each listing that game's Grind Brief rows (the same top three, same
  farmable gaps, same order). It is derived from the parties and roster it loads and
  stores nothing.
- The dashboard loads each game's live roster and parties through the existing
  services, without mounting the game pages or their hooks. A game whose load fails
  shows a short error line with a Retry for that game alone; the other games still
  render.
- A game with no brief rows is collapsed into a single "nothing to farm" line, so the
  page names every game it checked.
- Activating a dashboard row opens the game page with that entity open, the way a
  Grind Brief row does. The game's "All priorities" control opens the game page on its
  Priority view.
- Game pages accept two query parameters, read once after the roster and parties
  settle and then removed from the address: `open=<entity id>` opens that entity and
  `view=priority` shows the Priority view.
- Navbar gains a Dashboard link. The SelectionPage is unchanged.
- The shared `GrindBrief` takes an optional title and gives its heading a unique id, so
  several briefs can share one page.
- Signing in from the dashboard returns to `/dashboard`.

## Capabilities

### New Capabilities

- `shared-grind-dashboard`: the cross-game Grind Dashboard route, its loading and
  per-game error behaviour, and the game-page deep link it uses.

### Modified Capabilities

- `shared-game-registry`: adds a requirement that a roster-modality `GAMES` entry also declares a lazy
  brief source (Priority config, roster loader, party loader) that the dashboard reads;
  collection-modality entries do not.

## Impact

- `src/lib/games.ts` (+ test): optional `brief` lazy loader per roster game.
- New `src/pages/dashboard/` (page, CSS, loader hook, tests, story).
- `src/components/priority/GrindBrief.tsx`: `title` prop, `useId` heading.
- New `src/hooks/useDeepLink.ts`: `open` / `view` query parameter handling, called by each roster page.
- `src/App.tsx` route, `src/components/Navbar.tsx` link.
- `CONTEXT.md` glossary entry, `CLAUDE.md` L3 table row, Playwright spec.
- No database, service, or migration change.
