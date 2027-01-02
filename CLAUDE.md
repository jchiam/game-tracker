# Game Tracker

Multi-game roster and party tracker. React 19 + Vite + Supabase + Vercel. Currently tracks **Honkai Star Rail**, **Zenless Zone Zero**, **Reverse: 1999**, **Persona 5: The Phantom X**, **Arknights: Endfield**, **Neverness to Everness**, **Chaos Zero Nightmare**, **Silver Palace**, and the **Digimon Virtual Pets** collection (the first collection-modality tracker — see Tracker Modality in `CONTEXT.md`) tracked per product with its variants, copies per condition, and game progress (Product / Variant / Copy / Ownership / Playable / Game Progress in `CONTEXT.md`).

## Domain Language

[`CONTEXT.md`](CONTEXT.md) at the repo root is the canonical domain-language glossary: the games and their per-game entity nouns, Tracked Entity, Catalog, the data-flow model, Roster Persistence, Extras Adapter, Preference Rows, the Field Updater, the Game Card Shell, the Roster View, Party/Lineup, the Party Persistence Factory and its error semantics, and the Update Pipeline. Definitions live there; this file keeps the operational instructions. Consult `CONTEXT.md` for terminology in architecture reviews, specs, and naming discussions.

## Tech Stack

- **Frontend:** React 19 + TypeScript (strict) + Vite 8 + React Router 8
- **Backend:** Supabase (PostgreSQL + Google OAuth + RLS)
- **Images:** ImageKit CDN with on-the-fly transforms; local paths as fallback
- **Styling:** CSS per component + Style Dictionary design tokens (`src/styles/design-tokens.json` → `tokens.css`)
- **Testing:** Vitest + React Testing Library (unit), Playwright (e2e), MSW (API mocking)
- **CI/CD:** GitHub Actions (checks only) + Vercel Git integration (auto-deploy on push to main)
- **Data updates:** Automated scripts (`scripts/update-*-data.mjs`) + weekly GitHub Actions workflows

## Commands

```bash
npm run dev          # Vite dev server on :5173 + Style Dictionary watch
npm run build        # TypeScript check + Vite build (runs build:tokens first)
npm run lint         # ESLint
npm run format       # Prettier (write)
npm run format:check # Prettier (check — used in CI)
npm test             # Vitest unit tests
npm run test:e2e     # Playwright e2e tests
npm run verify:csp   # Verify CSP connect-src matches Supabase URL
npm run storybook    # Storybook dev server on :6006
npm run build:storybook # Build static Storybook
```

Pre-commit hook (Husky) runs: `openspec validate --all`.
Pre-push hook (Husky) runs: `format:check`, `lint`, `test`, `build`, `test:e2e`.

## Git

- Always use `git -c commit.gpgsign=false` — GPG signing is not configured in this environment.
- Conventional Commits style: `feat(r1999):`, `fix(hsr):`, `chore(n2e):`, `test:`, `refactor:`, `style:`.
- Game-scoped commits use the short game ID: `hsr`, `r1999`, `n2e`, `ae`, `p5x`, `zzz`, `czn`, `sp`, `dgm`.
- **Always run `npx openspec validate --all` before committing** when openspec specs or changes were modified. The pre-commit hook enforces this, but verify manually if unsure.

## Code Conventions

- **Components**: `export function Foo()` — named declaration, never default export (except `App`)
- **Props**: `interface FooProps {}` defined directly above the component in the same file
- **Hooks**: `use` prefix, camelCase filename (`useParties.ts`)
- **Services**: `<entity>Service.ts`, plain functional exports, no classes
- **Files**: PascalCase for components/pages; camelCase for hooks, services, utils
- **CSS**: one `.css` file per component, kebab-case class names, always use CSS variables from design tokens — no hardcoded colour/spacing values
- **Imports**: always use `@/` alias (never relative paths); use `import type` for type-only imports
- **Types**: defined manually in `src/types.ts` — never run `supabase gen types`

## Design System

The design system is organised in 4 layers. Higher layers build on lower ones.

```
L1  Design Tokens     src/styles/design-tokens.json → tokens.css
L2  Shared Styles     src/styles/card.css, controls.css, party.css, animations.css
L3  Shared Components src/components/ (Modal, GameSwitcher, AuthGate, …)
L4  Game Components   src/pages/{game}/components/ (game-unique only)
```

### L1 — Design Tokens

Tokens live in `src/styles/design-tokens.json` and are compiled to `src/styles/tokens.css` via Style Dictionary (`npm run build:tokens`). Never edit `tokens.css` directly.

- **Token-first CSS** — All color, spacing, radius, shadow, transition, duration, and z-index values MUST reference tokens. If a needed token doesn't exist, add it to `design-tokens.json` first, run `npm run build:tokens`, then reference it.
- **Game-specific colours** — Live under `color.{gameId}` in `design-tokens.json` (e.g., `color.hsr`, `color.r1999`, `color.n2e`).
- **Duration vs Transition tokens** — `--duration-*` for `animation` durations, `--transition-*` for CSS `transition` properties. Duration = time only; transition = time + easing.
- **No `transition: all`** — every `transition` enumerates the properties its state variants actually change (`transition: color var(--transition-fast), border-color var(--transition-fast)`). A selector whose states change nothing gets no transition at all.
- **Canonical names only** — `--color-brand-primary` not `--color-primary`, `--border-radius-md` not `--radius-md`.
- **Derived opacity via color-mix()** — When a rule needs "token hue at X% opacity" (badge fills/borders, tinted active states), write `color-mix(in srgb, var(--token) X%, transparent)` — never hardcode the hue as an `rgba()` literal. Badge convention: fill 25% / border 60% (20%/50% for the compact damage/arc/rarity badges). Neutral white/black overlay rgba() values (no token hue) stay literal.

### L2 — Shared Styles

| File                        | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/card.css`       | `.game-card` wrapper, header, overlay, controls, body, name, `.favorite-btn`, `.remove-btn`, `.edit-toggle-btn`, `.progress-section`, `.section-header`, `.card-section-group`/`.card-section-group-header` (canonical labeled group wrapping several `.progress-section`s — neutral, no per-game accent), `.equip-slot-grid`/`.equip-slot-cell`, the Target Build readout (`.build-prefs-display`, `.prefs-display-grid`, `.pref-stat-badge`, …)                                                                                                                                               |
| `src/styles/controls.css`   | `.level-slider`/`.level-value`, `.spinner-dot`, `.stat-chip`, `.toggle-btn`, `.game-select`, `.segmented-buttons`, `.substats-section`/`.substat-row`, `.equip-slot-card`/`.equip-slot-header`, `.is-gated`, `.readonly-stat`, `.game-card-image` loading states, `.loading-state`, `.error-state`, the roster filters (summary bar `.filter-bar`/`.filter-open-btn`/`.filter-summary`/`.filter-clear-btn`, editor dialog `.filter-editor`/`.filter-editor-body`/`.filter-editor-footer` holding the `.filter-row` matrix of `.filter-facet` rows, `.filter-chip` — Chip Facet in `CONTEXT.md`) |
| `src/styles/party.css`      | Lineups view: `.parties-tab`/`.parties-header`/`.parties-grid`, `.party-card`, `.party-tier-banner`, `.icon-btn`/`.party-favorite-btn`/`.edit-btn`/`.delete-btn`, `.slot-avatar` row                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/styles/animations.css` | All shared `@keyframes` + the global `prefers-reduced-motion` kill switch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Card class names are canonical** — all games use `.game-card`, `.game-card-header`, `.game-card-image`, `.game-card-overlay`, `.game-card-controls`, `.game-card-body`, `.game-card-name`. Game-specific CSS files only add overrides (padding, hover transforms) and game-unique rules. Never re-declare a rule already in `card.css` or `controls.css`.

**Party class names are canonical too** — all games render lineups from the shared `PartiesView` module using `party.css` classes (`.party-card`, `.party-name`, `.party-members-row`, `.slot-avatar`, …). The party favorite toggle is `.party-favorite-btn`, deliberately distinct from the roster card's `.favorite-btn` so route-split stylesheets can never clobber each other. All four games — including AE — render the canonical full party card; the `PartyViewConfig.variantClass` seam still exists for per-game visual overrides but no game currently uses it.

**Button styling is opt-in** — the global `button` rule in `index.css` is a minimal reset (font, colour, no background/border/padding, pointer cursor). The styled default (glass gradient, shimmer sweep, hover lift) is the `.btn` class; `.primary-action` / `.secondary-action` (App.css) layer colours on top of it, so those buttons are written `className="btn primary-action"`. Self-styled buttons (`.toggle-btn`, `.icon-btn`, `.favorite-btn`, …) do **not** take `.btn` and must declare their own appearance — never add `::before { display: none }` or `transform: none` opt-outs; if you need them, the button is inheriting styles it shouldn't.

### L3 — Shared Components

| Component                | CSS                       | Purpose                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Modal`                  | `Modal.css`               | Base modal + tabs + form-group input/textarea surfaces; `variant="sheet"` is the bottom-anchored Card Sheet; Escape closes only the topmost open modal                                                                                                                                         |
| `AddEntityModal`         | `AddEntityModal.css`      | Generic add-entity picker (Fuse search, exclusion, GameBadge rows)                                                                                                                                                                                                                             |
| `GameCardShell`          | uses `card.css`           | Structural shell of every roster card — header image/spinner/fallback, favorite/remove/edit controls, summary ⇄ edit collapse with measured height budgets; game cards fill its slots                                                                                                          |
| `TabbedEditorShell`      | uses `Modal.css`          | N-tab editor modal scaffold — tab bar, active-tab state, scroll region, per-tab header above the scroll region, Done footer with per-tab footer extra; `EquipmentEditorShell` and the Digimon progress editor compose it                                                                       |
| `EquipmentEditorShell`   | uses `Modal.css`          | Two-tab adapter over `TabbedEditorShell` for every equipment editor modal — equip tab + Build Preferences, equip-only header and footer extra; games fill the tab bodies (`CONTEXT.md`)                                                                                                        |
| `PartiesView`            | uses `party.css`          | Shared Party/Lineup view (`src/components/parties/`) — grid, card, editor; per-game `PartiesTab` files are config adapters over it                                                                                                                                                             |
| `PriorityView`           | `PriorityView.css`        | Shared Priority view (`src/components/priority/`) — Build Priority as tier groups of ranked read-only rows; per-game `priorityGaps.ts` supplies the Gap Rules (`CONTEXT.md`)                                                                                                                   |
| `GrindBrief`             | `GrindBrief.css`          | Shared Grind Brief (`src/components/priority/`) — landing-view strip of the top three party members with farmable gaps; passed to `RosterPageLayout` as `brief`, which hides it under a search or filter                                                                                       |
| `DashboardPage`          | `DashboardPage.css`       | Grind Dashboard at `/dashboard` (`src/pages/dashboard/`) — every roster game's Grind Brief on one page, loaded with one request through the games' `Game.brief` sources; rows deep-link (`?open=`/`?view=priority`, `useDeepLink`) into the game page                                          |
| `RosterTile`             | `RosterTile.css`          | Compact roster tile (Compact Roster in `CONTEXT.md`) — portrait, name, level, completion, temper edge in the completion colour, Glance Ladder, `Gear` grade corner; read-only, opens the Card Sheet; `RosterPageLayout` renders it at ≤640px for games whose priority config declares `glance` |
| `ProgressSection`        | uses `card.css`           | `.progress-section` + `.section-header` + `.section-value` wrapper                                                                                                                                                                                                                             |
| `GameBadge`              | uses game CSS             | Badge with `{variant}-badge {variant}-{modifier}` classes                                                                                                                                                                                                                                      |
| `StatChip`               | uses `controls.css`       | Compact stat display chip (`.stat-chip`); optional `icon` (`{ src, alt }`) led before the label (`.stat-chip-icon`)                                                                                                                                                                            |
| `PreferenceChainReadout` | uses `card.css`           | Read-only twin of `PreferenceChain` — one Target Build chain row (label, stat badges, operator badges, `≥` glyph); null on empty chain; used by HSR/N2E/P5X                                                                                                                                    |
| `BuildReadout`           | `BuildReadout.css`        | Roster-card header panel — `Complete N%` (Completion in `CONTEXT.md`) above the `ScoreBadge`, plus the no-target marker; every roster card passes it as `headerExtra`; weights in `src/pages/{game}/completionWeights.ts`                                                                      |
| `CompletionBreakdown`    | `CompletionBreakdown.css` | Collapsible `Complete N%` row listing each completion part's points and the `Most to gain` part; `GameCardShell` renders it first in the edit body from its `completion` prop and owns the open state                                                                                          |
| `GearStrip`              | `GearRating.css`          | Overview above the slots in the multi-slot equipment editors (`equipHeader`): each piece's grade, the two slots to farm first, jump to a slot; `ratings={null}` shows the no-target prompt                                                                                                     |
| `GearSlotSummary`        | `GearRating.css`          | Header of an equipment slot card: name, piece grade, farm mark, and a line per judged criterion (Set / Main / Subs) naming what to look for                                                                                                                                                    |
| `ScoreBadge`             | `ScoreBadge.css`          | Shared gear score row (`.score-badge.grade-{s..d}`): `Gear`, grade letter, number without `%`; hides on a negative sentinel; rendered inside `BuildReadout`                                                                                                                                    |
| `AuthGate`               | —                         | Sign-in prompt                                                                                                                                                                                                                                                                                 |
| `ErrorState`             | uses `controls.css`       | Page-level error surface (`.error-state`: ⚠ glyph + cause-neutral message + optional `btn primary-action` retry, `role="alert"`) — solid danger border, never `.empty-state`                                                                                                                   |
| `RouteErrorBoundary`     | uses `ErrorState`         | The one class component: wraps the lazy-route `Suspense` in `App.tsx`; a thrown render / chunk load renders `ErrorState` with a Reload action instead of a blank page                                                                                                                          |
| `LoadingState`           | uses `controls.css`       | Animated loading indicator (`.loading-state`: spinner-dot trio + label, `role="status"`) — every loading surface uses it; dashed `.empty-state` is reserved for true empty/no-match                                                                                                            |
| `ConfirmCheckbox`        | `ConfirmCheckbox.css`     | Checkbox with confirmation                                                                                                                                                                                                                                                                     |
| `GameSwitcher`           | `GameSwitcher.css`        | Game dropdown                                                                                                                                                                                                                                                                                  |
| `Navbar`                 | `Navbar.css`              | Top nav                                                                                                                                                                                                                                                                                        |
| `SavingToast`            | `SavingToast.css`         | Save indicator                                                                                                                                                                                                                                                                                 |
| `ToastContainer`         | `ToastContainer.css`      | Notification system                                                                                                                                                                                                                                                                            |

**Modal body convention (IMPORTANT)** — pass `bodyClassName` to the base `Modal` (usually `"modal-body"`, optionally extended `"modal-body foo-editor-body"` where a per-modal modifier class carries overrides) unless the dialog is deliberately full-bleed (`AddEntityModal`'s search + list is the only such case). `Modal` wraps children in that div; the canonical `.modal-body` rule in `Modal.css` owns padding, column layout, `overflow-y: auto`, and `max-height`. Omitting the prop renders children bare into `.modal-content` (flex column, `overflow: hidden`) with no padding or scrolling. `EquipmentEditorShell` keeps its own body div (its tab bar must stay outside the scroll region) but reuses the `.modal-body` class — games pass only their modifier class. Never hand-roll a wrapper div that re-declares what `.modal-body` provides.

Shared modal CSS: `src/components/parties/PartyEditorModal.css` (team builder). Per-game `Add*Modal` files are thin config wrappers over the shared `AddEntityModal` (title, entity noun, Fuse `searchKeys`, `getBadges` descriptors) — never re-implement the picker. Likewise, per-game `PartiesTab.tsx` files are thin config adapters over the shared `PartiesView` (`PartyViewConfig`: nouns, image resolvers, slot accent class, tier/favorite support, variant class) — never re-implement the party grid, card, or editor.

#### Build-preference primitives

Form controls shared across every build-preference / equipment editor (HSR relics, N2E cartridges, AE weapons) and card investment rows. All use `controls.css`.

| Component          | Purpose                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Select`           | Tokenized `<select>` (`.game-select`) — chevron, gold focus glow, `sm`/`md` size                                                                                   |
| `FormGroup`        | `.form-group` label + control wrapper                                                                                                                              |
| `LevelSlider`      | `.level-slider` with internal `getProgressStyle` fill + optional `.level-value`                                                                                    |
| `SegmentedButtons` | Single-exact button row; `coloring="static"` (per-option modifier class) or `"investment"` (active rung takes gradient colour); `allowDeselect`; per-option `icon` |
| `SubStatList`      | Stat-row list — discriminated `stat-only` (string[]) / `stat-value` ({type,value}[]); add/remove rows                                                              |
| `PreferenceChain`  | Ordered preference chain with `>` / `>=` / `OR` operators (StatChain)                                                                                              |
| `Stepper`          | Bounded integer control (`.stepper`): label, −/+ `.stepper-btn` pair disabled at `min`/`max`, `.stepper-value` readout; `compact` size — quantities, not flags     |
| `BuildComments`    | `FormGroup` + free-text textarea                                                                                                                                   |

**Use shared components for consistency.** All game cards must use `ProgressSection` for stat sections, `GameBadge` for type/element/afflatus badges, and `StatChip` for compact stat displays. All build-preference and equipment editors must compose the build-preference primitives above — `Select` (never a raw `<select>`), `LevelSlider` (never a raw range input), `SegmentedButtons` for discrete tiers/phases, `Stepper` for counts, `SubStatList` for stat-row lists, `PreferenceChain` for priority chains, `BuildComments` for notes. Don't re-implement these patterns with raw `<div>`/`<span>`/`<select>`/`<input>` elements.

### L4 — Game Components

Only game-unique UI belongs here. Game card CSS files contain:

- Card body padding/gap overrides
- Game-specific badge color classes (esper, path, afflatus)
- Game-specific equipment UI (relic grid, psychube section, cartridge slot)
- Game-specific score/tier badges
- Game-specific button rows and sliders beyond `.level-slider`

**Adding a new game card:** Compose `GameCardShell` — pass the game's badges, summary chips, summary line, header extra (`BuildReadout`), and edit sections as slots; never re-implement the header, controls, or collapse mechanics (Game Card Shell in `CONTEXT.md`). The card accepts the layout's `RosterCardProps` (`autoEdit`, `onEditCommit`, `heldReason`, `isExiting`, `onExitEnd`, `inSheet`) and forwards them to the shell. Use canonical `.game-card-*` class names inside slot content. Import game-specific CSS for overrides only. Check `card.css` and `controls.css` before declaring any new rule — it may already exist.

### Storybook

Storybook documents L1–L3 of the design system. Run `npm run storybook` to browse.

- **Stories colocated next to source** — `Foo.stories.tsx` lives next to `Foo.tsx`. Token/style stories live in `src/styles/`.
- **Every design system change must update Storybook** — new token → update `DesignTokens.stories.tsx`; new shared style → update `CardPatterns` or `ControlPatterns` stories; new shared component → create a `.stories.tsx` with all variants.
- **Use Controls addon** — all component props should be interactive via Storybook Controls. Use `fn()` from `storybook/test` for action callbacks.
- **Don't create stories for L4 game components** — game-specific components change too frequently and require complex mock data.

## Architecture — Per-Game Module Pattern

Code is organised by game. Each game gets its own subdirectory. Shared code lives in `src/components/`, `src/lib/`, `src/utils/`, `src/types.ts`; cross-game tuning values live in `src/config/`.

**Data flow:** static `ALL_*` arrays merged at runtime with DB rows → hook state → components.
**Writes:** always go through the service layer; batch/debounce via `usePendingSaves` (1000 ms) — never bypass it for DB mutations.

### Directory Layout

For a game called `{game}` with primary entity `{Entity}` (e.g., "character", "arcanist"):

```
src/
├── data/{game}/
│   ├── {entities}.ts          # Static catalog: interface + ALL_{ENTITIES} array
│   └── {equipment}.ts         # Optional: equippable items catalog
├── services/{game}/
│   ├── {entity}Service.ts     # Config adapter over rosterPersistence (Supabase CRUD)
│   ├── {entity}Service.test.ts
│   ├── partyService.ts        # Supabase CRUD for parties/lineups
│   └── partyService.test.ts
├── hooks/{game}/
│   ├── use{Entities}.ts       # React hook: load, add, remove, update, search/filter
│   ├── use{Entities}.test.ts
│   ├── useParties.ts          # React hook: party CRUD
│   └── useParties.test.ts
├── pages/{game}/
│   ├── {Game}Page.tsx         # Main page: roster view + lineups view toggle
│   ├── {Game}Page.css
│   ├── {Game}Page.test.tsx
│   └── components/
│       ├── {Entity}Card.tsx       # Card component for tracked entity
│       ├── {Entity}Card.css
│       ├── {Entity}Card.test.tsx
│       ├── Add{Entity}Modal.tsx   # Modal to pick entity from catalog
│       ├── Add{Entity}Modal.test.tsx
│       ├── PartiesTab.tsx         # Config adapter over shared PartiesView (Lineups tab)
│       └── PartiesTab.test.tsx    # Config-wiring tests only
scripts/
│   └── update-{game}-data.mjs    # Fetches latest entity/equipment data from external sources
.github/workflows/
│   └── update-{game}-data.yml    # Weekly cron to run update script + auto-PR
```

### Layer Responsibilities

1. **Data layer** (`src/data/{game}/`): Static catalog arrays auto-generated by update scripts. Export an interface and a `const ALL_{ENTITIES}` array. Never edit manually — update the script instead.

2. **Service layer** (`src/services/{game}/`): Thin config adapter over the shared roster-persistence core (`src/services/rosterPersistence.ts`). Each game's `{entity}Service.ts` calls `createRosterPersistence(config)` and re-exports the produced functions as `load{Entities}FromDB`, `insert{Entity}`, `delete{Entity}`, `update{Entity}`, plus the Load Cache trio `readCachedRoster`, `refreshRosterCache`, `prefetchRoster` and the combined-load handle `rosterQuery`; `partyService.ts` calls `createPartyPersistence(config)` and re-exports `loadParties`, `saveParty`, `deleteParty` (+ `toggleFavoriteParty` for R1999/N2E) and `readCachedParties`, `refreshPartiesCache`, `prefetchParties`, `partiesQuery`. The Grind Dashboard loads every game's two queries in one `load_game_rows` RPC (`src/services/dashboardLoad.ts`), described by those handles; an embed in a `select` must stay a plain `table ( ... )` (no alias, no join hint) so `describeSelect` can derive it, and each embedded table needs exactly one foreign key to its parent. Loads write the Load Cache (`CONTEXT.md`); never read `localStorage` for roster data anywhere else. Game-specific write functions (`upsertRelic`, `saveBuildPrefs`, `saveCartridgePreferences`, …) stay as per-game exports; preference-chain savers delegate to the shared `savePreferenceRows` helper and equipped-slot savers (`upsertRelic`, `upsertDisc`) to the shared `upsertEquipmentSlot` helper — both are single-round-trip, atomic `supabase.rpc` calls, never hand-written call sequences. The core owns `DB_ENABLED` early-return and error handling; the `user_profiles` row each insert's FK needs is provisioned by the `on_auth_user_created` trigger, never by the client. Config shapes, the `extras` seam, and party error semantics are defined in `CONTEXT.md` (Roster Persistence, Extras Adapter, Preference Rows, Party Persistence Factory).

3. **Hook layer** (`src/hooks/{game}/`): React state management over the shared `useRoster` skeleton. Loads from DB on session change, painting the Load Cache copy first: pass the service's `readCachedRoster` / `refreshRosterCache` as `readCached` / `refreshCache` (parties: `readCachedParties` / `refreshPartiesCache`, and `isAuthLoading` as `useParties`'s third argument), and pass the hooks' `freshness` to `RosterPageLayout` through `combineFreshness`. Mutations are ignored unless fresh (Freshness in `CONTEXT.md`); a party write outside `useParties` takes its `writeGuard`. Optimistic updates with rollback on error. Uses `usePendingSaves` for debounced saves. Plain field/patch updaters are declared as data via the shared `makeFieldUpdater` / `applyPatch` (Field Updater in `CONTEXT.md`) — never hand-write the optimistic set / ref lookup / dbId-guard / queue mechanics for them; only updaters that read current state (N2E awakening) or write through `queueAction` (relics, preference chains) get custom bodies. Exposes `getFilteredRoster` (Fuse.js search).

4. **Page layer** (`src/pages/{game}/`): Composes hooks + components. Two views: "Roster" (entity cards grid) and a second view passed as `RosterPageLayout.secondView` — "Lineups" (party tab) for roster-modality games, "Completion" for collection-modality trackers. Roster-modality games also pass `thirdView` / `thirdViewLabel="Priority"`: the shared `PriorityView` over the game's `priorityGaps.ts` config (Build Priority in `CONTEXT.md`), and `brief`: the shared `GrindBrief` over the same config (Grind Brief in `CONTEXT.md`), omitted while the parties are loading or failed. View state (view switch, search, sort toggle, add-modal, filtered roster) comes from the shared `useRosterView` hook (Roster View in `CONTEXT.md`) — pages pass sort modes, placeholder, add title, the roster hook's `getFilteredRoster`, and the live tracked array as config; never hand-write the state quartet or sort-descriptor objects. The filtered roster is basis-aware (Projection Stability in `CONTEXT.md`): entity edits never evict or reorder a card mid-gesture; pages pass the hook's `cardView` to `RosterPageLayout` with a `renderCard(entity, shell)` that spreads `{...shell}` into the game card — `shell` carries the per-card projection wiring (`autoEdit`, `onEditCommit`, `heldReason`, exit props, `inSheet`), so pages never hand-write it. Pages still wire `projection.refreshBasis(id)` to equipment-modal closes and favorite toggles, and keep their filter wrappers referentially stable across edits. Roster-modality pages also pass `compactTiles: true` to the hook and their priority config as `tileConfig`: at phone width the layout renders read-only tiles that open the entity's card in the Card Sheet (Compact Roster in `CONTEXT.md`). Opening an entity from another view goes through the hook's `openEntity` (roster view + search by name + auto-edit mark; the Card Sheet in the compact roster) — never hand-write the view switch and search update. Level and rung caps live in `src/hooks/{game}/*Limits.ts`, shared by hook clamps, card controls, and gap rules — never restate a cap as a literal. Auth gating, loading/error states, and layout live in `RosterPageLayout`.

5. **Update script** (`scripts/update-{game}-data.mjs`): Fetches from external APIs (wikis, GitHub repos), downloads images, uploads to ImageKit, regenerates `src/data/{game}/*.ts` files. Idempotent — skips already-uploaded assets unless `--reupload-*` flags passed. Has a matching `.github/workflows/update-{game}-data.yml` that runs weekly + manual dispatch, auto-creates a PR with changes. Pipeline plumbing (env loading, ImageKit init/exists/upload, the per-asset `ensureAsset` skip-or-upload skeleton, `--reupload-*` parsing, `fetchJSON`/`downloadImage`, `slugify`/`esc`, catalog diffing, generated-file banner) lives once in `scripts/lib/pipeline.mjs` — scripts import it, never copy it; game-specific fetching, mapping, and codegen bodies stay in each script. Per-asset loops call `ensureAsset` with a source-specific fetch closure and drive counters/missing lists off its `'skipped' | 'uploaded' | 'failed'` result — never hand-write the exists-check/reason-log/try-catch/upload skeleton.

### Wiring a New Game Into the App

After creating the per-game module, connect it in these places:

1. **`src/types.ts`** — Add `{Game}Tracked{Entity}` and its `{Game}{Entity}Patch` type. Parties need no per-game type: every game uses the shared `Party` / `PartyMember`.
2. **`src/lib/games.ts`** — Add one `GAMES` registry entry (id, name, path, developer, description, icon, color, coverImage, bgClass, `modality`, lazy `Page`, and for a roster game a lazy `brief` thunk to a new `src/pages/{game}/briefSource.ts` — see Grind Dashboard in `CONTEXT.md`). This alone wires the route, the GameSwitcher group, and the SelectionPage section (`modality` — `roster` or `collection` from `src/lib/modalities.ts` — picks which). Array order is display order.
3. **`src/lib/games.test.tsx`** and **`tests/selection-page.spec.ts`** — Both hardcode the registry: the ordered id list in the unit test, and the card counts and `nth()` image positions in the e2e spec.
4. **`src/styles/design-tokens.json`** — Add `color.{id}` (`selStart` / `selMid` plus the game's badge hues), run `npm run build:tokens` and commit the regenerated `tokens.css`, then list the new variables in `DesignTokens.stories.tsx` (a `Game: {Name}` group and the selection-gradient group).
5. **`src/index.css`** — Add the `.selection-card-header.bg-{game}-sel` gradient over those tokens.
6. **`public/assets/`** — Commit only the two app-shell images; all catalog art (portraits, icons) lives on ImageKit and is never written into the repo: the switcher icon (`icons/{id}-icon.webp`) and the selection cover (`{game}/selection-cover.webp`). Check the cover at 390px wide too, where the SelectionPage shows it as a small 4:3 tile; adjust its `object-position` if the subject is cropped out.
7. **`jonzone-supabase`** — Add the tables in one migration there (Database Conventions below). The same migration must replace `assert_game_table` with the new prefix added to its allowlist regex, or `save_party` and the other RPCs reject the game's tables. Apply it before the app change merges.
8. **`vercel.json`** — If a new external image domain is needed, add it to CSP `img-src`.
9. **`.env.template`** — Add any new env vars.

Reference implementation: Reverse: 1999 (`src/hooks/reverse1999/useArcanists.ts`, `src/services/reverse1999/arcanistService.ts`, `src/pages/reverse1999/Reverse1999Page.tsx`).

### Database Conventions

- Table names: `{game_prefix}_tracked_{entities}`, `{game_prefix}_parties`, `{game_prefix}_party_members`.
- All tables use UUID primary keys (`gen_random_uuid()`).
- `profile_id TEXT NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE`.
- Unique constraint on `(profile_id, {entity}_id)` for tracked entity tables.
- Tracked entity tables carry `deleted_at TIMESTAMPTZ` (nullable, no default): removing an entity soft-deletes it so its build survives a restore (Roster Persistence in `CONTEXT.md`). Never hard-delete a tracked row from the client.
- Party members: `slot_index INTEGER NOT NULL` with game-appropriate CHECK constraint + `UNIQUE(party_id, slot_index)`.
- Enable RLS on all tables. Use user-scoped policies in the cached form `profile_id = (select auth.uid())::text`, never a bare `auth.uid()`.
- Index `profile_id` on main tables, `party_id` on member tables.
- Migrations live in the separate [`jonzone-supabase`](https://github.com/jchiam/jonzone-supabase) repo, which owns the Supabase project shared with tcg-tracker and toy-tracker. Never add a `supabase/` directory or migrations here.
- Migration filename (in `jonzone-supabase`): `YYYYMMDD000000_game_{change}.sql`, e.g. `YYYYMMDD000000_game_add_{game}_tables.sql`. Incremental schema changes get separate timestamped migrations. game-tracker tables stay in the `public` schema.
- Never run `supabase gen types` — types are hand-authored in `src/types.ts`.

### Image Pipeline

- Static entity catalogs reference local asset paths: `/assets/{game}/{entity-type}/{id}.webp`.
- Update scripts download images and upload to ImageKit. Images are NOT stored in the repo.
- `src/lib/imagekit.ts` provides `getMugshotUrl()`, `getAvatarUrl()`, etc. to resolve local paths → ImageKit CDN URLs with transforms.
- Add new transform functions to `imagekit.ts` as needed for game-specific image treatments.
- **Gate item icons** (the in-game art for a rare-item gate: P5X Everlasting Incense / Venus Gem, ZZZ Hamster Cage Pass) are declared once per game in two tables and nowhere else: `scripts/lib/{game}-items.mjs` (`GAME` + `GATE_ITEMS` of `{ id, name, source, crop? }`) and `src/pages/{game}/gateItems.ts` (`GATE_ITEMS` of `{ name, imageUrl }`, `satisfies Record<string, GateItem>`). Rendering (crop, then contain-pad to a 128² WebP), the `/assets/{game}/items/{id}.webp` path, and the upload loop are the shared `ensureItemIcons` step in `scripts/lib/item-icons.mjs`; each script runs it **last** (after its catalogs are written — a failure warns, never aborts) and forces it with `--reupload-items`. The app resolves icons only through `src/lib/gateItems.ts` (`gateItemIconUrl`, `namedGateIcon` for text that does not name the item such as "Gated", `decorativeGateIcon` with empty alt for text that does) over `getItemIconUrl`; filter chips take the URL only. Adding a game adds one row to `scripts/lib/gate-items.contract.test.mjs`, which keeps both tables in step. After a `--reupload-items` run, purge the `getItemIconUrl` URL form.

### Catalog Data Sources (`dgm`)

The Digimon product catalog is **curated, not fetched** — `scripts/seeds/dgm-products.json` (products with their variants) is the source of truth and external sources only inform it. When touching the seed or its script:

- **Wikimon** (`wikimon.net`) is the fact source for release dates, version lists, shell colourways, and product images. It is a MediaWiki with an open `api.php`; content is CC BY-SA 3.0 (attributed in the generated-file banner). Each product names its Wikimon page in `wikimon` (a variant may override it), and a variant's `imageSource` is written as `wikimon:<File name>` — the script resolves it to a URL at run time. Variant ids are the ImageKit asset names (`/assets/digimon/devices/{variantId}.webp`); never rename one.
- `node scripts/update-dgm-data.mjs --sync-wikimon` prints a drift report per product (colourways / versions with no variant, variant years the page does not list, image candidates, unreferenced list pages) and writes nothing. Run it while editing the seed; fold what matters in by hand. Never make it write.
- **Bandai / Premium Bandai** product pages are the primary source for verification only — they expire after sale.
- **Humulos / Digitama Hatchery** (`humulos.com/digimon`) is **not** a catalog source (no dates, colourways on three pages only) and its scripts and layout are reserved by the author. Its partner / friend / map guides may **inform** a hand-written progress guide (below) as a cross-check against the device and its manual, but no script ever fetches Humulos.
- **Progress guides** (`scripts/seeds/dgm-guides/<productId>.json`) describe a product's in-game checklist: the `overall` formula and tracks → groups → items with `hint` / `requires`. Written once — the software never updates — and attached to the product by the same script, which rejects a guide whose file name matches no product. Item ids are `{trackId}:{slug}`; keep `requires` acyclic.
- Scope is the modern era (2010 onward); the 1997–2000s originals are out. Fix products in the seed, then regenerate — never in `src/data/digimon/`.

### Catalog Data Sources (`p5x`)

Thieves are fetched from Prydwen's CloudFront origin, which can lag the game by months (collab units, units added after the origin's last build). `scripts/seeds/p5x-thieves.json` is the **overlay seed** for thieves Prydwen lacks: each entry carries the full `P5xThief` shape plus `imageSource` (an https URL for the card art, or `null` while none is sourced) and a free-text `note`. The script validates the seed, merges it after the fetched list, and uploads seed images through the same `ensureAsset` path. Rules:

- A seed entry's `id` is the slug Prydwen will give the unit (its `www.prydwen.gg/persona-5x/characters/<slug>` path), so tracked rows keyed on it survive the hand-off. Upstream wins on collision: once the slug appears in the fetched list, the run warns and the seed entry is deleted by hand.
- `role` and `element` use Prydwen's job vocabulary as already present in `thieves.ts` (`Single-target`, `Buffer`, `Navigator`, …), not in-game job names.
- Personas Prydwen lacks go in `scripts/seeds/p5x-personas.json` under the same rules (the `P5xPersona` shape minus `sourceId`/`imageUrl`, plus `imageSource`, `note`, and an optional `crop` `{ left, top, size }` face box in source pixels — Prydwen's persona icons are face close-ups). Seed personas are emitted with `sourceId: 'seed:<id>'`; when Prydwen lists the persona, the name-keyed pin carries the id over to the real unitId.
- **Mindscape Core eligibility** (`hasMindscapeCore`) comes from **Lufelnet**'s global character table (`lufel.net/data/character_info_glb.js`, `has_innate: true`), proved reachable from a GitHub runner. The table is JavaScript, so `scripts/lib/p5x-lufel.mjs` scans it as text — **never evaluate downloaded JavaScript**. Its entries are keyed by Korean display name and join to thief ids only through `scripts/seeds/p5x-lufel-pins.json` (`[{ lufelKey, id, note }]`). A flagged key with no pin fails the run naming it; a pin to an id outside the catalog fails with "add to overlay seed" (seed the thief first). Flags are add-only: a run that would clear a committed flag aborts unless `--allow-removals` is passed, and a table with no flags at all while flags are committed always aborts.
- Lufelnet's KR table (`lufel.net/data/character_info.js`) is a **report only**: the run prints `Flagged in KR, not yet global:` with each Thief KR flags ahead of global (unpinned keys with their English name, marked `needs a pin`), so pins can be written before global flags them. It never sets a flag, and a KR fetch or parse failure only warns.
- The run prints each newly flagged Thief as `    ◆ core+ <name> (<id>)`, and the workflow copies those lines into the auto-PR body under "Mindscape Core added this run". Review rule: check each against the official patch notes; clear a wrong flag by fixing the pin on the PR branch and re-running with `--allow-removals`.
- **Gate item icon sources** (Everlasting Incense, Venus Gem — the rare items behind the Rose-gated and Venus-gated chips; shared rule under Image Pipeline) are Lufelnet's material calculator images (`lufel.net/apps/material-calc/img/skill_rose.png`, `mind_skill2.png`; PNGs only, no Lufelnet JavaScript is run). The incense source is two roses on a stem, so its table entry crops the right-hand bloom.
- Fix thieves and personas in their seeds, then regenerate — never in `src/data/persona-5-phantom-x/`.

### Catalog Data Sources (`czn`)

The combatant and Partner **lists, taxonomy, and art** come from **CZN Meta Decks** (`cznmetadecks.com`, CDN `cdn.czndecksmeta.com`), which publishes the game's own unit catalogs keyed by the game's character id (`charId`). Prydwen supplies only the Memory Fragment set catalog. Its CloudFront origin (`d2ankz0m1a0dsp.cloudfront.net`, the same seam as `p5x`) stopped receiving site builds in May 2026, and `www.prydwen.gg` is behind a Cloudflare JS challenge no script passes. **Game8 is not a source:** it sits behind an AWS WAF bot challenge (`x-amzn-waf-action: challenge`, HTTP 202) that GitHub-hosted runners never pass, so the weekly workflow failed every run while Game8 supplied the lists. Any new CZN source must be proved reachable from a GitHub runner before it is adopted. Rules:

- The script reads the Meta Decks `/characters` page and takes the hashed English `catalog/v2/en/combatants.<hash>.json` and `partners.<hash>.json` URLs from it every run, never hardcoded (`scripts/lib/czn-metadecks.mjs`). Both catalogs are fetched and mapped before anything is uploaded or written.
- Combatants: only units with `released: true` are emitted. The catalog also holds the game's unreleased, placeholder, and test units, which are counted as excluded. Rarity `SSR`/`SR` → 5/4. `className` and `egoType` map to the display spelling through fixed tables (`knight` → `Vanguard`, the other classes title-cased; `EGO_LOVE`/`EGO_NORMS`/`EGO_NARCISSISM`/`EGO_CREED`/`EGO_INSTINCT` → `Passion`/`Order`/`Justice`/`Void`/`Instinct`). An unmapped value is emitted title-cased and the run warns naming the entry: add its display name to the table. The catalog has no combatant faction, so each committed combatant keeps the `faction` it was generated with and a new one gets `null` (catalog-only — no badge or filter).
- Partners: the catalog has **no released flag** and includes Partners the game has not released. Every Partner is emitted except those listed in `scripts/seeds/czn-partner-holds.json` (`[{ charId, name, note }]`). The run prints each added unit, and the workflow copies those lines into the auto-PR body. Review rule: an added Partner that is not out in game goes into the hold-back seed. A hold whose charId the catalog no longer lists is warned about. Rarity `RARITY_SSR`/`RARITY_SR`/`RARITY_R` → 5/4/3. `factionId` maps to the display spelling through a table (`vagabond` → `Wanderer`, `silayma` → `Sileyma`, `iron_rain` → `Ironrain`, `holy_warcross` → `The Holy Crusaders`, …; empty → `null`). Partner `class` uses the combatant class vocabulary — it is the equip join key (a Combatant's Partner picker offers only same-class Partners).
- Combatant and Partner `id` is `slugify(name, '-')`. **Ids never change once committed**: `scripts/seeds/czn-id-pins.json` (`{ combatants, partners }`, each pin `{ charId, id, name, note }`) pins a charId to its committed id when the game spells a name differently from the spelling the id was minted from (`Lillian → lilian`, `Westmacott → westmaccot`); display names follow the game. A run that would drop a committed combatant, Partner, or Memory Fragment set id aborts listing it — add a pin, or pass `--allow-removals` for a deliberate removal.
- Art: every catalog unit has an 804×924 transparent portrait (`face/character/portrait_character_{charId}.webp`) and a 124² face icon (`face/character/face_character_{charId}.webp`). Two assets are uploaded per combatant. The **portrait** (`chaos_zero_nightmare/combatants`) has its transparent margin trimmed so the default `getMugshotUrl` top-anchored crop lands on the figure — no CZN-specific portrait resolver. The **face crop** (`chaos_zero_nightmare/combatant_faces`, ≤256 px square) is what party slots and picker rows show, through `getCznCombatantFaceUrl`, which derives the face path from `imageUrl` (the catalog carries no face field). The face icon is a template that locates the head in the portrait and the crop is cut from the portrait at full resolution; a weak match uploads the icon itself and the run names the unit (`scripts/lib/czn-face-crop.mjs`). A **Partner icon** (`chaos_zero_nightmare/partners`) is the same face crop of the Partner's portrait. Partner icons uploaded before December 2026 are Prydwen's 160² crops of the same art and are kept; only new Partners get the face crop unless `--reupload-partners` is passed. The match runs only when the asset is missing or forced.
- `scripts/seeds/czn-art-overrides.json` (`{ combatants: [{ id, face, note? }] }`, normally empty) sets a combatant's face box by hand: `face` (`{ left, top, side }` in pixels of the untrimmed 804×924 portrait) replaces the located face crop. A malformed entry, a duplicate id, or a box outside the portrait aborts the run.
- `--reupload-combatants` forces portraits and faces; `--reupload-combatant-faces` forces faces only (use it after editing a `face` override); `--reupload-partners` forces Partner icons. The reupload modes and the face-crop upload loop live in `scripts/lib/czn-art.mjs`, tested with stubbed fetchers.
- **A reupload does not refresh caches.** It replaces a file under the same path, and ImageKit serves every URL with `max-age=31536000`, so the CDN and browsers keep the old image. After any `--reupload-*` run, purge the affected URLs through the ImageKit purge API (`client.cache.invalidation.create({ url })`, once per transformed URL form the app requests — for combatants the `getMugshotUrl` form, and for faces the `getCznCombatantFaceUrl` form), then clear the browser cache before judging the result. A purge cannot reach another visitor's browser cache.
- `scripts/seeds/czn-combatants.json` and `scripts/seeds/czn-partners.json` are the **overlay seeds** for a released unit Meta Decks has not listed yet (normally empty): each entry carries the `CznCombatant` / `CznPartner` shape plus `imageSource` (an https URL, or `null`) and a free-text `note`, and its `id` must equal the slug of its `name` or the run aborts (Partner rarities 3–5). Its face crop or icon is the top square of `imageSource`. Meta Decks wins on collision: once the id appears in the fetched list, the run warns and the seed entry is deleted by hand. Never seed an unreleased unit with guessed taxonomy.
- **Memory Fragment sets** (the relic analog, Phase 3) come from the same script, from Prydwen. Prydwen publishes no page-data or static query for sets: the list is a hardcoded `[{ID,Name,Effect,Type}]` array inside the memory-fragments page's webpack component chunk, located every run through `webpack.stats.json` (`assetsByChunkName["component---src-pages-chaos-zero-nightmare-memory-fragments-tsx"]`) and parsed by regex in `scripts/lib/czn-fragments.mjs` — **never evaluate downloaded JavaScript** (no `eval` / `new Function`). Set icons are Gatsby fixed images inlined in the same chunk (60² is the largest Prydwen serves; hashed `/static/` directories change per build and the ID→file binding is positional, so both are read from the chunk, never hardcoded) → ImageKit `chaos_zero_nightmare/fragment_sets`. Set `id` is `slugify(name, '-')` (Prydwen spelling; an apostrophe becomes its own separator, e.g. `conquerer-s-aspect`); `Effect` text is not emitted. `scripts/seeds/czn-fragment-sets.json` is the set overlay seed (`id`, `name`, `pieces` 2 or 4, `imageSource`, `note`; its `id` must equal the slug of its `name` or the run aborts — the shared rule in `scripts/lib/czn-seeds.mjs`). `--reupload-fragment-sets` forces the icons. The slot model (slot names, fixed mains, main/substat pools) is hand-maintained game knowledge in `src/data/chaos-zero-nightmare/fragments.ts` — the one file under `src/data/chaos-zero-nightmare/` that is edited by hand (ZZZ `discs.ts` precedent); card short names live in `fragment_set_short_names.ts`.
- Fix combatants, partners, and sets in their seeds, then regenerate — never in `src/data/chaos-zero-nightmare/` (except `fragments.ts` / `fragment_set_short_names.ts`, which are hand-maintained by design).

### Catalog Data Sources (`sp`)

The Character, Motive and Implement set catalogs are **curated, not fetched** — `scripts/seeds/sp-characters.json`, `scripts/seeds/sp-motives.json` and `scripts/seeds/sp-implement-sets.json` are the source of truth, and there is no fetched list and no weekly workflow. `node scripts/update-sp-data.mjs` validates the three seeds, uploads images, and generates the three catalog files. When touching a seed or the script:

- All seeds are JSON arrays. A character entry holds `id`, `name`, `rarity` (4 or 5), `attribute` (Reactor Attribute), `identity`, `combatStyle` (string or `null`), `imageSource` (an https URL, or `null`), and optionally `crop`, `variants`, and a free-text `note`. A Motive entry holds `id`, `name`, `rarity` (3 to 5), `identity`, `imageSource`, and optionally `crop` and `note`. An Implement set entry holds `id`, `name`, `shortName` (the card digest label), `pieces` (`{ head, neck, secondary, accessory }`, exactly those four keys, each a non-empty piece name), `imageSource`, and optionally `crop` and `note`; sets have no rarity and are emitted by name. The wiki has no set emblem, so a set's icon is its Head piece art. The Implement slot model (order, labels, glyphs) is hand-maintained in `src/data/silver-palace/implements.ts`, the one file under `src/data/silver-palace/` edited by hand. A malformed entry aborts the run, naming the seed and the entry, before any upload or write.
- An `id` is a **hand-assigned kebab-case slug** of the launch name, unique per catalog and frozen once shipped: a rename in the game changes `name`, never `id`. **Never derive an id from a name in code:** names get corrected after launch and are not guaranteed unique, and tracked rows key on the id. A run whose seed lacks a committed id aborts listing it; pass `--allow-removals` for a deliberate removal. The guard reads the committed catalog files back (`scripts/lib/sp-codegen.mjs`), so a catalog that was hand-edited or reformatted aborts the run as well: restore it from git and rerun.
- **Avatar Variants** (`CONTEXT.md`) are part of the character's seed entry: `variants` is a list of at least two `{ id, label, imageSource, crop? }` with ids unique within the character (the Detective's `male` and `female`, in that order). The first variant is the default.
- **Images are the only thing the script downloads**, each from its entry's `imageSource` on `silverpalacegame.wiki` (`img.silverpalacegame.wiki`), the only host used. The optional `crop` (`{ left, top, width, height }` in source pixels) cuts the portrait from the source illustration. Paths: `/assets/silver-palace/characters/{id}.webp`, a variant at `/assets/silver-palace/characters/{id}--{variantId}.webp` (ImageKit `silver_palace/characters`), Motive art in `silver_palace/motives`, and Implement set icons in `silver_palace/implement_sets` (`/assets/silver-palace/implement-sets/{id}.webp`). An entry with a `null` `imageSource` is emitted with its path and no upload. `--reupload-characters`, `--reupload-motives`, `--reupload-implement-sets`, and `--reupload-all` force uploads; the cache rule in the `czn` block applies afterwards.
- **Where a person reads launch data** when adding an entry: **Prydwen**'s Silver Palace pages (`www.prydwen.gg/silver-palace/`), cross-checked against the Fandom wiki's character infoboxes (`silverpalace.fandom.com`) and the fan wiki's Motive list (`silverpalacegame.wiki/equipment/motives/`). **No script ever reads Prydwen:** it answers scripts with a Cloudflare bot challenge (the same fact the `czn` block records), and getting past it would be evading a bot check.
- The fan wiki still carries **closed-beta data** (one launch Motive missing, several Motive names differing from launch, the Detective listed as two characters), so its names are never used. It supplies images only.
- Fix characters, variants, Motives, and Implement sets in their seeds, then rerun the script — never in `src/data/silver-palace/` (except `implements.ts`, which is hand-maintained by design).

### Testing Conventions

- Tests colocated next to source: `Foo.tsx` → `Foo.test.tsx`. E2e tests in `tests/`.
- Service tests: mock `@/lib/supabase` via `vi.doMock`, using the shared `createBuilder` query-builder mock from `src/test/mocks/supabase.ts`. Generic CRUD behaviour (DB-disabled paths, error handling, catalog merge) is tested once in `src/services/rosterPersistence.test.ts`; per-game service tests cover only config wiring (load mapping, column map, insert defaults) and game-specific write functions. A hook or page test that `vi.mock`s a per-game service must also stub `readCachedRoster` / `refreshRosterCache` (or `readCachedParties` / `refreshPartiesCache`). `src/test/setup.ts` clears the Load Cache after every test.
- Component tests: use `@testing-library/react` `render` with mock data fixtures.
- Use `vi.fn()` for mocks; `userEvent.setup()` for user interactions.
- Use `src/test/mocks/supabase.ts` helpers (`createMockSession`, `createMockUser`) for auth fixtures.
- Run `npm test` before marking any fix or feature complete.

#### Hook tests — hoisted mock pattern (IMPORTANT)

Hook tests **must** use hoisted `vi.mock()` at module level with static imports — **never** `vi.doMock()` + `vi.resetModules()` + dynamic `import()`. The dynamic approach creates a fresh module graph per test, which means React, the hook, and `renderHook` may run in different instances — causing flaky state update races on slow CI runners.

**Correct pattern** (see `src/hooks/honkai-star-rail/useCharacters.test.ts`):

```typescript
// Hoisted mocks — run before any imports
vi.mock('@/services/{game}/{entity}Service', () => ({
  loadFromDB: vi.fn(),
  insert: vi.fn(),
  // ...
}));
vi.mock('@/hooks/usePendingSaves', () => ({
  usePendingSaves: () => ({
    pendingSaveCount: 0,
    queueUpdate: vi.fn((_k, updates, flush) => flush(updates)),
    queueAction: vi.fn((_k, action) => action()),
  }),
}));
vi.mock('@/utils/toast', () => ({ addToast: vi.fn() }));

// Static imports — same module instance throughout
import { useMyHook } from '@/hooks/{game}/useMyHook';
import * as service from '@/services/{game}/{entity}Service';
const mockLoad = vi.mocked(service.loadFromDB);

// Per-test reconfiguration via mock references
beforeEach(() => {
  vi.clearAllMocks();
  mockLoad.mockResolvedValue([]);
});
```

**Why `usePendingSaves` must be mocked**: it installs a `beforeunload` listener and uses `setTimeout` internally. Mocking it with a synchronous `queueUpdate` that calls `flushFn` immediately makes tests deterministic.

**Error-path tests**: use `mockRejectedValue` on the shared mock reference, spy on `console.error` to suppress expected noise:

```typescript
it('sets error on DB failure', async () => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  mockLoad.mockRejectedValue(new Error('DB down'));
  const { result } = renderHook(() => useMyHook(session, false));
  await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
  expect(result.current.isLoadError).toBe(true);
  spy.mockRestore();
});
```

### Known Limitations

- **The combined load RPC is verified outside the unit suite too.** `load_game_rows` (the Grind Dashboard's one request) is exercised only by its migration's checklist in a throwaway `postgres:16` container; unit tests assert the payload and the mapping, and `tests/dashboard.spec.ts` stubs the call.
- **Multi-row writes are RPCs; their atomicity is verified outside the unit suite.** Every write that touches more than one row — preference-row replacement (`replace_preference_rows`), equipped-slot upsert (`upsert_equipment_slot`), party save (`save_party`) — runs inside a `SECURITY INVOKER` plpgsql function so it commits or rolls back as a unit under the caller's RLS, in one round trip. Never reintroduce a client-side call sequence for these. The mocked service tests only assert the RPC payload shape; the functions themselves (rollback on failure, RLS enforcement, the `assert_game_table` allowlist) are exercised by applying the full migration history (from `jonzone-supabase`) to a throwaway `postgres:16` container. `jonzone-supabase` CI (`scripts/check-migrations.sh`, every PR) replays the history on a fresh Supabase Postgres, fails any app-schema table without RLS, and lints function bodies — but it does not exercise rollback or RLS behaviour, so re-run the container check whenever a migration touches an RPC.

## Shared Components

Reuse these existing shared components — don't recreate them:

- `AuthGate` — shown when user is not logged in
- `ErrorState` — page-level error surface with optional retry for every failed load (roster ladder, parties tab, route boundary); errors never render in `.empty-state`
- `RouteErrorBoundary` — app-level boundary around the lazy routes; renders `ErrorState` with Reload instead of a blank page
- `LoadingState` — animated loading indicator for every loading surface (never render loading text in `.empty-state`)
- `SavingToast` — shows when pendingSaveCount > 0
- `addToast(message, type, options)` — `options` is a duration in ms or `{ durationMs?, action? }`; `action` (`{ label, onClick }`) renders one button that runs once and dismisses the toast (the roster's Undo)
- `Modal` — base modal with overlay, close button, keyboard handling
- `AddEntityModal` — generic entity-picker modal; per-game `Add*Modal` files are config wrappers over it
- `ConfirmCheckbox` — checkbox with confirmation dialog
- `GameSwitcher` — dropdown to switch between games (auto-hides on selection page)
- `usePendingSaves` — debounced save queue hook (shared across all games)
- `useRosterView` — roster-page view state hook (view switch, search, sort toggle, add-modal, filtered roster)
- `useAuth` — Google OAuth via Supabase

## Key Files

| File                                | Purpose                                                                                                                                                                                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONTEXT.md`                        | Canonical domain-language glossary — games, entity nouns, persistence concepts                                                                                                                                                                            |
| `src/types.ts`                      | All shared domain types — single source of truth                                                                                                                                                                                                          |
| `src/index.css`                     | CSS custom properties (colours, spacing, radii, transitions)                                                                                                                                                                                              |
| `src/lib/supabase.ts`               | Supabase client (10 s timeout, auto session refresh)                                                                                                                                                                                                      |
| `src/hooks/usePendingSaves.ts`      | Debounced DB write queue — reuse for all mutations                                                                                                                                                                                                        |
| `src/services/rosterPersistence.ts` | Shared roster + party CRUD factories + `savePreferenceRows` — all game services are config adapters over it                                                                                                                                               |
| `src/utils/scoring/`                | Shared equipment-scoring core — `matchStatShapes`, `createEquipmentScore` factory (set-term plugin), `getScoreGrade`; `defineGear` derives a game's score and its per-piece ratings from one config, and the HSR/ZZZ/CZN/N2E/P5X scorers are such configs |
| `src/config/thresholds.ts`          | Cross-game tuning values — `EQUIPMENT_SCORE_PASS_GRADE` (A): the grade at which an equipment score stops being a Build Priority gap; the grade scale itself is unchanged                                                                                  |
| `scripts/lib/pipeline.mjs`          | Shared update-script plumbing (ImageKit, flags, diffing) — all update scripts compose it                                                                                                                                                                  |
| `.env.template`                     | Required env var names (`VITE_SUPABASE_*`, `VITE_IMAGEKIT_*`)                                                                                                                                                                                             |

## Guard Rails

- **Never** run `vercel deploy` or push to Vercel without explicit instruction.
- **Never** `git push` without explicit instruction.
- **Always** run `npm run lint && npm run format:check` before committing.
- **Never** hand-edit `src/data/**` — those files are generated by scripts in `scripts/`.
- **Never** commit `.env.local`.
- Don't add new external domains without updating CSP in `vercel.json` and running `npm run verify:csp`.
- Don't skip RLS on new Supabase tables.
