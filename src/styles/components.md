# Game Tracker — Component Library Reference

Design system for a dark-themed game progression tracker. All tokens referenced here are defined in `src/styles/design-tokens.json` and generated into `src/styles/tokens.css`.

**Theme summary (Temper):** Warm Ink background (`--color-bg-base: #0e1014`), Slate glass surfaces with backdrop blur, Porcelain text (`--color-text-primary: #e9e4d8`), the rust→amber→gold→verdigris temper ramp (`--color-temper-*`) as brand — gold (`--color-brand-primary: #d4af37`) is its third anchor — purple secondary accent (`--color-brand-accent: #8b5cf6`). System-native type: Bahnschrift display, Segoe UI body, Cascadia Mono data.

---

## Global Patterns

### Buttons

Base `<button>` is globally styled with glassmorphism, shimmer `::before` effect, and gold hover glow.

| Class               | Description                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------- |
| _(default)_         | Glassmorphism button, gold border + glow on hover                                        |
| `.primary-action`   | Gold gradient fill, black text, extrabold label                                          |
| `.secondary-action` | Transparent, muted border, white on hover                                                |
| `.icon-btn`         | Circular, no text, icon-only                                                             |
| `.close-btn`        | Top-right modal close, transparent, ✕ symbol                                             |
| `.remove-btn`       | Danger remove (✕), red hover color `--color-ui-danger`                                   |
| `.remove-btn-block` | Card-sheet remove: full-width danger outline, "Remove {name}"; `.is-confirming` fills it |
| `.favorite-btn`     | Favorite toggle (★/☆), gold when active                                                  |

```html
<button>Default</button>
<button class="primary-action">Save</button>
<button class="secondary-action">Cancel</button>
<button class="close-btn">✕</button>
<button class="remove-btn">✕</button>
<button class="remove-btn-block">Remove Acheron</button>
<button class="favorite-btn active">★</button>
```

**Tokens used:** `--color-brand-primary`, `--color-brand-primary-glow`, `--color-ui-border`, `--color-text-primary`, `--color-ui-danger`, `--transition-normal`, `--border-radius-md`

---

### Form Group

Consistent label + input/textarea/select pattern used across all modals.

```html
<div class="form-group">
  <label>Field Label</label>
  <input type="text" placeholder="..." />
</div>
<div class="form-group">
  <label>Notes</label>
  <textarea rows="3" placeholder="..."></textarea>
</div>
```

**Tokens used:** `--color-bg-surface`, `--color-ui-border`, `--color-text-primary`, `--color-text-secondary`, `--typography-font-size-base`, `--spacing-md`, `--border-radius-md`

---

### Canonical pill badge (`.game-badge`)

All header "pill" badges share one base class, `.game-badge`, defined once in
`src/styles/card.css`: `padding: 3px 8px`, `--border-radius-badge`, `--typography-font-size-xs`,
bold, UPPERCASE, `letter-spacing: 0.04em`, `backdrop-filter: blur(8px)`, `1px solid` border,
tight line-height, `white-space: nowrap`. The shared `GameBadge` component emits
`game-badge {variant}-badge {variant}-{modifier}`; the few badges rendered by hand (the picker
modals) include `game-badge` in their class string too.

Per-game stylesheets contribute **only** the per-variant colour rule — text colour plus a tinted
fill and border derived from the same variant token via
`color-mix(in srgb, var(--token) 25%, transparent)` (fill) and `60%` (border). They never
re-declare the base, and never hardcode the hue as an rgba() literal.

### Element Badge (HSR)

Canonical pill (`.game-badge` base). The standalone `.element-*` classes set text colour + a
coloured border and are **shared with the party slot-avatar**; the badge's tinted fill is added
by the compound `.element-badge.element-*` rules (so it doesn't bleed into the avatar). Uppercase
label.

| Class modifier       | Element   | Color                                     |
| -------------------- | --------- | ----------------------------------------- |
| `.element-lightning` | Lightning | `--color-hsr-element-lightning` (#d97afe) |
| `.element-imaginary` | Imaginary | `--color-hsr-element-imaginary` (#f4d258) |
| `.element-fire`      | Fire      | `--color-hsr-element-fire` (#f84f36)      |
| `.element-ice`       | Ice       | `--color-hsr-element-ice` (#47c7fd)       |
| `.element-quantum`   | Quantum   | `--color-hsr-element-quantum` (#7864aa)   |
| `.element-wind`      | Wind      | `--color-hsr-element-wind` (#5bc89f)      |
| `.element-physical`  | Physical  | `--color-hsr-element-physical` (#bcbcbc)  |
| `.element-thunder`   | Thunder   | `--color-hsr-element-thunder` (#d97afe)   |

```html
<span class="game-badge element-badge element-fire">Fire</span>
<span class="game-badge element-badge element-ice">Ice</span>
```

**Tokens used:** `--border-radius-badge`, `--typography-font-size-xs`, `--color-hsr-element-*`

---

## Card Patterns (canonical, all games)

Every game's roster card is built from the same canonical `.game-card-*` skeleton in
`src/styles/card.css` and `src/styles/controls.css`. Game CSS files add only overrides
(padding, hover transforms) and game-unique rules — they must **never** re-declare a
rule that already exists in `card.css` or `controls.css`. See the **Card Patterns** and
**Control Patterns** Storybook stories for live examples.

### Collapse mechanism (static summary ⇄ edit body)

A card body toggles between a read-only summary and an editing body by adding
`.is-editing` to `.game-card-body`. The structure is identical across HSR, R1999, and
N2E; each game only tunes two height budgets via custom properties set inline on the
card root (`--game-card-summary-max-height`, `--game-card-edit-max-height`).

```html
<div class="game-card-body is-editing">
  <h3 class="game-card-name">Unit Name</h3>

  <!-- collapses to height 0 when .is-editing -->
  <div class="game-card-static-summary">
    <div class="game-card-static-summary-inner">
      <div class="game-card-static-stats">
        <!-- StatChips colored by investment (see below) -->
      </div>
      <div class="game-card-static-line">Equipped Gear · Lv 60 · A5</div>
    </div>
  </div>

  <!-- expands from height 0 when .is-editing -->
  <div class="game-card-edit-body">
    <div class="game-card-edit-body-inner">
      <!-- ProgressSections, sliders, toggle buttons -->
    </div>
  </div>

  <button class="edit-toggle-btn">✎</button>
</div>
```

| Class                             | Description                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `.game-card-static-summary`       | Collapsed read-only summary — outer height-clip element                       |
| `.game-card-static-summary-inner` | Summary content wrapper (flex, gap, padding) — measured for the height budget |
| `.game-card-static-stats`         | Row of `StatChip`s (`.stat-chip`)                                             |
| `.game-card-static-line`          | Single-line equip digest (truncates with ellipsis)                            |
| `.game-card-edit-body`            | Editing container, height-animated open/closed                                |
| `.game-card-edit-body-inner`      | Edit-body content wrapper                                                     |
| `.edit-toggle-btn`                | ✎ toggle that flips `.is-editing`                                             |

**Tokens used:** `--spacing-3`, `--spacing-md`, `--spacing-lg`, `--typography-font-size-sm`, `--color-text-secondary`

### Equipment slot grid & Target Build readout (shared)

Two shared card patterns in `card.css` used by the equipment-tracking games:

| Class                                                               | Description                                                                      |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `.equip-slot-grid`                                                  | Card-entry grid of clickable equipment slots (6 columns default; games override) |
| `.equip-slot-cell`                                                  | One slot cell; `.active` when the slot holds an item                             |
| `.equip-slot-icon`                                                  | Per-slot glyph inside a cell (games size/tint via modifiers)                     |
| `.equip-slot-img`                                                   | Set icon image inside a cell (when the game has set art)                         |
| `.build-prefs-display`                                              | Target Build `ProgressSection` wrapper                                           |
| `.prefs-display-grid`                                               | Read-only preference rows container                                              |
| `.pref-display-row` / `.pref-display-label` / `.pref-display-chain` | One labeled preference row                                                       |
| `.pref-stat-badge` / `.pref-operator-badge`                         | Stat chip + operator connector (>, ≥, OR)                                        |
| `.build-comments-row` / `.pref-comments-text`                       | Free-text comments row                                                           |

Clicking a slot cell opens the game's unified equipment editor modal anchored to
that slot. HSR (6 relic slots) uses the default column count; P5X overrides to 5
(`.p5x-rev-grid`) and shows glyphs (no set art). The modal's per-slot grouping
cards use `.equip-slot-card` / `.equip-slot-header` from `controls.css`, and the
set-gating dim `.is-gated` is shared there too.

### Investment-color language (`getProgressStyle`)

`src/utils/progressGradient.ts` maps a normalized progress value to a continuous
**rust → amber → gold → teal** gradient (`getProgressStyle(value, min, max)`). It is the
single source of truth for "how invested is this unit" color across all games:

- **Summary chips** — each `StatChip` in `.game-card-static-stats` gets its `color` and
  `borderColor` from `getProgressStyle` (e.g. `Lv 80`, `P5`, `R15`).
- **Level sliders** — the `.level-slider` track fill plus `--slider-fill-color` /
  `--slider-fill-glow` (thumb fill + glow) derive from the same value, so the slider and
  the chip for that value read the same color.
- **Gear one-liner** — `.game-card-static-line` text is tinted by the gradient
  (full-investment teal when equipped, dull rust `—` when empty).

Anchor stops: `0% #8a6050` (rust, uninvested) → `33% #c88040` (amber) → `67% #d4af37`
(gold) → `100% #40c8a0` (teal, complete). See the **Investment Color** Storybook story.

> Intrinsic properties (rarity, element, afflatus) are **not** investment and keep their
> own fixed badge colors — only progress/level/equip state uses the gradient.

---

## Shared Components

### Navbar

`src/components/Navbar.tsx` | `src/components/Navbar.css`

Sticky top navigation bar with glassmorphism. Contains game switcher (left), auth section (right).

```html
<nav class="navbar">
  <div class="nav-left">
    <!-- GameSwitcher -->
  </div>
  <div class="nav-auth">
    <span class="user-email">user@example.com</span>
    <button>Sign Out</button>
  </div>
</nav>
```

**Tokens used:** `--color-bg-surface`, `--color-ui-border`, `--color-brand-primary`, `--z-index-sticky`, `--transition-normal`

---

### GameSwitcher

`src/components/GameSwitcher.tsx` | `src/components/GameSwitcher.css`

Dropdown selector for switching between tracked games. Animated with `slideIn` keyframe.

| Class                   | Description                                |
| ----------------------- | ------------------------------------------ |
| `.switcher-trigger`     | Button that opens dropdown                 |
| `.switcher-dropdown`    | Dropdown panel, `z-index: --z-index-modal` |
| `.dropdown-item`        | Individual game option                     |
| `.dropdown-item.active` | Currently selected game, gold left border  |
| `.back-to-selection`    | Footer link to game selection page         |

```html
<div class="game-switcher">
  <button class="switcher-trigger">Game Name ▾</button>
  <div class="switcher-dropdown">
    <div class="dropdown-header">SWITCH GAME</div>
    <div class="dropdown-item active">
      <img class="dropdown-game-icon" src="..." alt="" />
      <span class="switcher-game-name">Honkai: Star Rail</span>
      <span class="active-indicator">●</span>
    </div>
    <div class="dropdown-item">...</div>
    <a class="back-to-selection" href="/">← Back to Selection</a>
  </div>
</div>
```

**Tokens used:** `--color-brand-primary`, `--color-focus-glow`, `--color-bg-elevated`, `--shadow-lg`, `--border-radius-lg`, `--transition-fast`, `--z-index-modal`

---

### Modal

`src/components/Modal.tsx` | `src/components/Modal.css`

Base modal shell. Overlay dismisses on mousedown outside modal content. Escape key closes. Animated with `slide-up` + `fade-in` keyframes.

```html
<div class="modal-overlay">
  <div class="modal-content">
    <div class="modal-header">
      <h2>Modal Title</h2>
      <button class="close-btn">✕</button>
    </div>
    <!-- children -->
    <div class="modal-body">
      <!-- form-groups, lists, etc. -->
    </div>
    <div class="modal-footer">
      <button class="secondary-action">Cancel</button>
      <button class="primary-action">Save</button>
    </div>
  </div>
</div>
```

**Tokens used:** `--color-bg-surface`, `--shadow-modal`, `--border-radius-lg`, `--z-index-modal`, `--spacing-lg`, `--spacing-md`

---

### AddEntityModal (shared across games)

`src/components/AddEntityModal.css`

Search + scrollable list pattern used by every game's entity picker — AddCharacterModal (HSR / N2E), AddArcanistModal (R1999), AddOperatorModal (AE).

```html
<div class="modal-content add-entity-modal">
  <div class="modal-header">...</div>
  <div class="modal-search">
    <input class="modal-search-input" placeholder="Search..." />
  </div>
  <ul class="modal-list">
    <li class="modal-list-item">
      <div class="modal-list-img-wrapper">
        <img src="..." alt="" />
      </div>
      <span class="modal-list-name">Character Name</span>
      <span class="game-badge element-badge element-fire">Fire</span>
      <button class="add-btn">+</button>
    </li>
  </ul>
</div>
```

**Tokens used:** `--color-bg-surface`, `--color-ui-border`, `--color-brand-primary`, `--spacing-md`, `--border-radius-md`

---

### PartyEditorModal (shared across games)

`src/components/PartyEditorModal.css`

Party/lineup creation and editing. Used by every game's party editor with game-specific entity names.

| Class                          | Description                                                  |
| ------------------------------ | ------------------------------------------------------------ |
| `.tier-selector .toggle-btn`   | Tier selector buttons (S+/S/A/B) — shared `SegmentedButtons` |
| `.toggle-btn.tier-{s…}.active` | Selected tier, lit with the per-tier categorical color       |
| `.team-slot`                   | Empty or filled team member slot                             |
| `.slot-avatar`                 | Circular character/arcanist avatar                           |
| `.remove-member-btn`           | Remove member from slot (✕)                                  |

The tier row renders via the shared `SegmentedButtons` (`single` + `allowDeselect`,
static `tier-*` modifier); only the per-tier active colours are game-local here.

```html
<div class="modal-content party-editor-modal">
  <div class="form-group">
    <label>Party Name</label>
    <input type="text" />
  </div>
  <div class="form-group">
    <label>Tier</label>
    <!-- <SegmentedButtons className="tier-selector" …/> renders: -->
    <div class="segmented-buttons tier-selector" role="group">
      <button class="toggle-btn tier-Splus active">S+</button>
      <button class="toggle-btn tier-S">S</button>
      <button class="toggle-btn tier-A">A</button>
      <button class="toggle-btn tier-B">B</button>
    </div>
  </div>
  <div class="team-slots">
    <div class="team-slot filled">
      <img class="slot-avatar" src="..." alt="" />
      <button class="remove-member-btn">✕</button>
      <span class="slot-name">Name</span>
    </div>
    <div class="team-slot empty">
      <button class="add-slot-btn">+</button>
    </div>
  </div>
  <div class="form-group">
    <label>Notes</label>
    <textarea></textarea>
  </div>
</div>
```

**Tokens used:** `--color-tier-splus/s/a/b`, `--color-brand-primary`, `--color-ui-danger`, `--border-radius-full` (avatars), `--spacing-md`, `--typography-font-size-base`

---

### ConfirmCheckbox

`src/components/ConfirmCheckbox.tsx` | `src/components/ConfirmCheckbox.css`

Two-step confirmation checkbox. First click enters "confirming" state with 3s timeout; second click confirms. Used for destructive actions (e.g., clear traces).

| Class/state                    | Description                                                  |
| ------------------------------ | ------------------------------------------------------------ |
| `.confirm-checkbox`            | Default state                                                |
| `.confirm-checkbox.confirming` | Warning state — yellow/orange border, `pulse-warn` animation |
| `.confirm-checkbox.checked`    | Confirmed state — gold glow                                  |

```html
<div class="confirm-checkbox">
  <div class="checkbox-box"><!-- checkmark or empty --></div>
  <span>Confirm action</span>
</div>
```

**Tokens used:** `--color-brand-primary`, `--color-brand-primary-glow`, `--color-ui-warning`, `--border-radius-sm`, `--transition-fast`

---

### SavingToast

`src/components/SavingToast.tsx` | `src/components/SavingToast.css`

Inline "Saving..." indicator with animated dots. Conditionally rendered while save is in progress.

```html
<div class="saving-toast">
  <div class="saving-toast-dots">
    <span class="saving-toast-dot"></span>
    <span class="saving-toast-dot"></span>
    <span class="saving-toast-dot"></span>
  </div>
  <span>Saving...</span>
</div>
```

**Tokens used:** `--color-brand-primary`, `--color-text-secondary`, `--border-radius-full`, `--typography-font-size-base`
**Animation:** `saving-toast-pulse` with staggered `animation-delay` on each dot

---

### ToastContainer

`src/components/ToastContainer.tsx` | `src/components/ToastContainer.css`

Stacked toast notification list, fixed bottom-right. Each toast slides in from right.

| Class            | Type    | Background token           |
| ---------------- | ------- | -------------------------- |
| `.toast-error`   | Error   | `--color-toast-error-bg`   |
| `.toast-warning` | Warning | `--color-toast-warning-bg` |
| `.toast-success` | Success | `--color-toast-success-bg` |
| `.toast-info`    | Info    | `--color-toast-info-bg`    |

```html
<div class="toast-container">
  <div class="toast toast-error" role="alert">
    <span class="toast-icon">✕</span>
    <span class="toast-message">Something went wrong</span>
    <button class="toast-close">✕</button>
  </div>
  <div class="toast toast-success" role="alert">
    <span class="toast-icon">✓</span>
    <span class="toast-message">Saved successfully</span>
    <button class="toast-close">✕</button>
  </div>
</div>
```

**Tokens used:** `--color-toast-*-bg`, `--color-toast-*-border`, `--shadow-md`, `--z-index-toast`, `--border-radius-md`, `--spacing-md`, `--typography-font-size-base`
**Animation:** `toast-slide-in`

---

### ErrorState / AuthGate

`src/components/ErrorState.tsx` | `src/components/AuthGate.tsx`

ErrorState is the page-level error surface (`.error-state`, `controls.css`): solid danger-hued border and fill, `role="alert"`, cause-neutral message, optional retry. Never rendered inside `.empty-state` — an error must not read as "nothing here". AuthGate shows the sign-in prompt.

```html
<!-- ErrorState -->
<div class="error-state" role="alert">
  <span class="error-state-glyph" aria-hidden="true">⚠</span>
  <p class="error-state-message">Couldn't load your roster.</p>
  <button class="btn primary-action">Retry</button>
</div>

<!-- AuthGate -->
<div class="auth-gate">
  <h2>Sign in to continue</h2>
  <p>Track your progress across games.</p>
  <button class="primary-action">Sign In with Google</button>
</div>
```

---

### BuildReadout (shared across games)

`src/components/BuildReadout.tsx` | `BuildReadout.css`

The roster-card header panel for every roster-modality game, passed as `headerExtra`. Takes the
result of `calculateCompletion` and, in games that score gear, the gear score. The first row is
`Complete` and the percentage rounded down, coloured inline by `getProgressStyle`, never with a
letter grade. The `ScoreBadge` row follows. While a target is unset, a marker names it
(`No relic target`) and wraps within the panel's width; when no target is set and gear cannot be
scored, the marker reads `Gear` `No target` in the badge's place. It is the only percentage in the
header.

```html
<div class="build-readout">
  <div class="build-readout-row build-readout-completion">
    <span class="build-readout-label">Complete</span>
    <span class="build-readout-value">70%</span>
  </div>
  <!-- ScoreBadge -->
  <div class="build-readout-marker build-readout-missing" role="note">No Light Cone target</div>
</div>
```

**Tokens used:** `--color-text-secondary`, `--typography-font-family-data`, `--typography-font-size-xs`, `--typography-font-weight-bold`, `--spacing-1`, `--spacing-2`, `--border-radius-sm`

---

### CompletionBreakdown (shared across games)

`src/components/CompletionBreakdown.tsx` | `CompletionBreakdown.css`

The first item of every roster card's edit view, rendered by `GameCardShell` from its `completion`
prop. A full-width button reads `Complete` and the percentage; it expands into one row per completion
part, in declaration order: label, then points earned and possible, rounded down to one decimal. The
row with the most points left carries `Most to gain`, and a part with an unset target reads
`No target`. Controlled: the shell owns the open state so that toggling re-measures the edit body
height, and it starts every edit collapsed.

```html
<div class="completion-breakdown">
  <button class="completion-breakdown-toggle" aria-expanded="true">
    <span>Complete</span>
    <span class="completion-breakdown-percent">72%</span>
    <span class="completion-breakdown-chevron" aria-hidden="true">▾</span>
  </button>
  <ul class="completion-breakdown-list">
    <li class="completion-breakdown-row">
      <span>Traces</span>
      <span class="completion-breakdown-mark">Most to gain</span>
      <span class="completion-breakdown-points">0 / 20</span>
    </li>
  </ul>
</div>
```

**Tokens used:** `--color-brand-primary`, `--color-text-primary`, `--color-text-secondary`, `--typography-font-family-data`, `--typography-font-family-display`, `--typography-font-size-sm`, `--typography-font-size-xs`, `--typography-font-weight-semibold`, `--spacing-1`, `--spacing-2`, `--spacing-sm`, `--spacing-md`, `--border-radius-sm`, `--border-radius-md`, `--transition-fast`

---

### GearStrip and GearSlotSummary (scoring games)

`src/components/GearStrip.tsx`, `src/components/GearSlotSummary.tsx` | `GearRating.css`

Piece ratings in the equipment editors. `GearStrip` is passed as `equipHeader`, so it stays above the
scrolling slots: one button per slot with its grade or `Empty`, and `Farm 1st` / `Farm 2nd` on the two
slots to farm first. A button scrolls to the slot card with the same `data-slot` and focuses its header.
`groups` splits the slots under labels. With `ratings={null}` it asks for a target instead.
`GearSlotSummary` replaces a bare `.equip-slot-header`: slot name, grade, farm mark, and one line per
judged criterion. Without a `rating` it renders only the name. States and grades carry text for screen
readers.

```html
<div class="gear-slot-summary">
  <div class="equip-slot-header" tabindex="-1">
    Body <span class="gear-farm-mark">Farm first</span>
    <span class="gear-grade grade-c" role="img" aria-label="Grade C">C</span>
  </div>
  <ul class="gear-lines" aria-label="Body match">
    <li class="gear-line is-wrong">
      <span class="gear-line-state" role="img" aria-label="Wrong">✗</span>
      <span class="gear-line-name">Set</span> <span>want Musketeer of Wild Wheat</span>
    </li>
  </ul>
</div>
```

**Tokens used:** `--color-score-grade-*`, `--color-brand-primary`, `--color-input-surface`, `--color-ui-border`, `--color-text-primary`, `--color-text-secondary`, `--typography-font-family-data`, `--typography-font-size-xs`, `--typography-font-size-sm`, `--typography-font-size-lg`, `--spacing-1`, `--spacing-2`, `--spacing-sm`, `--spacing-md`, `--border-radius-sm`

---

### ScoreBadge (shared across games)

`src/components/ScoreBadge.tsx` | `ScoreBadge.css`

The gear score row for every game that scores gear (HSR, ZZZ, CZN, N2E, P5X), rendered inside
`BuildReadout`. Takes a numeric score; renders the label `Gear`, the grade letter, and the rounded
number without a percent sign, or **nothing** when the score is a negative sentinel (insufficient
data). The grade comes from the shared `getScoreGrade` scale (S ≥ 90, A ≥ 70, B ≥ 50, C ≥ 30, else D)
and the number's colour from the game-agnostic `--color-score-grade-*` ramp.

```html
<div class="score-badge grade-a">
  <span class="score-badge-label">Gear</span>
  <span class="score-badge-readout">
    <span class="score-badge-grade">A</span>
    <span class="score-badge-value">82</span>
  </span>
</div>
```

**Tokens used:** `--color-score-grade-{s,a,b,c,d}`, `--color-text-primary`, `--color-text-secondary`, `--typography-font-family-data`, `--typography-font-family-display`, `--typography-font-size-xs`, `--typography-font-weight-bold`, `--spacing-2`

---

## Pages

### SelectionPage

`src/pages/SelectionPage.tsx` | `src/pages/SelectionPage.css` (card styles in `src/index.css`)

Game selection page: one section per Tracker Modality, each with its own grid. Above 640px a game is a full card with a cover, overlay gradient, badge, developer tag, and description.

At 640px and below (the compact roster breakpoint) the same markup becomes cover tiles in three equal columns: a 4:3 cover and the game name. The tag, description, badges, subtitles, and entrance animation are off, and one sign-in hint stands in for the badges.

| Class                     | Description                                                        |
| ------------------------- | ------------------------------------------------------------------ |
| `.selection-content`      | Page modifier on `.main-content`, widens the shell to 1400px       |
| `.selection-hero`         | Centred page title and subtitle                                    |
| `.selection-signin-hint`  | Signed-out hint, visible at phone width only                       |
| `.selection-section`      | One modality: header plus grid                                     |
| `.selection-grid`         | Auto-fill 360px columns; three equal columns at phone width        |
| `.selection-card`         | Full card button — gold hover border + glow; a tile at phone width |
| `.selection-card-header`  | 320px cover area; 4:3 at phone width                               |
| `.selection-card-overlay` | Gradient overlay (dark top + bottom) over the cover                |
| `.game-character-image`   | Cover art, scales on hover                                         |
| `.selection-card-badges`  | Badge cluster, bottom-right of the cover                           |
| `.requires-login-badge`   | "REQUIRES LOGIN" pill badge, gold border                           |
| `.selection-card-body`    | Name, tag, description                                             |
| `.game-name`              | Game name, turns gold on hover                                     |
| `.game-tag-badge`         | Small muted developer pill (e.g. "HoYoverse")                      |
| `.game-description`       | Body text                                                          |

```html
<main class="main-content selection-content">
  <header class="selection-hero">
    <h1 class="selection-title">Your Trackers</h1>
    <p class="selection-subtitle">Pick something to track.</p>
  </header>
  <p class="selection-signin-hint">Pick a tracker to sign in with Google.</p>
  <section class="selection-section">
    <header class="selection-section-header">
      <h2 class="selection-section-title">Live-Service Rosters</h2>
      <p class="selection-section-subtitle">Gacha rosters, builds, and lineups.</p>
    </header>
    <div class="selection-grid">
      <button class="selection-card">
        <div class="selection-card-header bg-honkai-star-rail-sel">
          <img class="game-character-image" src="..." alt="Honkai Star Rail" />
          <div class="selection-card-overlay"></div>
          <div class="selection-card-badges">
            <span class="requires-login-badge">Requires Login</span>
          </div>
        </div>
        <div class="selection-card-body">
          <div class="game-title-row">
            <h3 class="game-name">Honkai Star Rail</h3>
            <span class="game-tag-badge">HoYoverse</span>
          </div>
          <p class="game-description">Track trailblazers, relics, and warp progress.</p>
        </div>
      </button>
    </div>
  </section>
</main>
```

**Tokens used:** `--color-bg-surface`, `--color-ui-border`, `--color-brand-primary`, `--shadow-card-hover`, `--border-radius-lg`, `--border-radius-md`, `--typography-font-size-5xl`, `--spacing-xl`, `--spacing-sm`
**Animation:** `fade-in-up` with staggered `animation-delay` per card; `fade-in-down` for hero; none at phone width

---

### HsrPage / Reverse1999Page

`src/pages/honkai-star-rail/HsrPage.tsx` | `src/pages/reverse1999/Reverse1999Page.tsx`

Main game page. Shared layout: hero header → view selector tabs (Roster / Lineups) → controls bar (search + sort + add) → content grid.

| Class                                      | Description                                        |
| ------------------------------------------ | -------------------------------------------------- |
| `.page-hero`                               | Full-width hero with gradient title + subtitle     |
| `.view-selector`                           | Tab row, switches between Roster and Lineups views |
| `.view-btn`                                | Individual tab button                              |
| `.view-btn.active`                         | Active tab — gold border + glow                    |
| `.roster-controls`                         | Search + sort + add button row                     |
| `.roster-search-input`                     | Text input with magnifier icon                     |
| `.sort-btn`                                | Sort toggle, shows current sort label              |
| `.add-character-btn` / `.add-arcanist-btn` | Primary add button (+)                             |
| `.roster-grid`                             | Responsive card grid                               |
| `.empty-state`                             | No-results message                                 |

```html
<div class="game-page">
  <header class="page-hero">
    <h1 class="page-title">Honkai: Star Rail</h1>
    <p class="page-subtitle">Your roster</p>
  </header>

  <div class="view-selector">
    <button class="view-btn active">Roster</button>
    <button class="view-btn">Lineups</button>
  </div>

  <div class="roster-controls">
    <input class="roster-search-input" placeholder="Search..." />
    <button class="sort-btn">
      <span class="sort-btn-label">SORT</span>
      <span class="sort-btn-value">Name ↑</span>
    </button>
    <button class="add-character-btn">+</button>
  </div>

  <div class="roster-grid">
    <!-- CharacterCard or ArcanistCard items -->
  </div>
</div>
```

---

## Game-Specific Components

### CharacterCard (HSR)

`src/pages/honkai-star-rail/components/CharacterCard.tsx` | `CharacterCard.css`

Roster card for a Honkai: Star Rail character. Built on the canonical
`.game-card-*` skeleton + collapse mechanism (see **Card Patterns**). Two modes:
collapsed static summary and edit mode (toggled by ✎).

**Header (`.game-card-header`):** canonical image + overlay + controls. Game-unique
badges in `.game-card-badges`:

| Class                | Description                                             |
| -------------------- | ------------------------------------------------------- |
| `.element-badge`     | Element type pill (`element-fire`, `element-ice`, …)    |
| `.path-badge`        | Path type pill (`path-the-hunt`, `path-harmony`, …)     |
| `.build-readout`     | Completion and gear score panel (shared `BuildReadout`) |
| `.hsr-overlay-right` | Groups the panel + edit toggle (HSR-local)              |

**Collapsed summary (`.game-card-static-summary`):**

- `.game-card-static-stats` — `StatChip`s for `Lv {n}`, `Traces ✓/✗`, `Relics n/6`,
  each colored by `getProgressStyle` (investment gradient).
- `.game-card-static-line` — relic-set one-liner (abbreviated set names + counts,
  tinted by gradient; `—` via `.no-equip` when nothing equipped).

**Edit body (`.game-card-edit-body-inner`):**

| Class                  | Description                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `.progress-section`    | Level / Eidolons / Traces sections (shared `ProgressSection`)                        |
| `.level-slider`        | Shared `LevelSlider` with gradient fill via `--slider-fill-color` / `-glow`          |
| `.equip-slot-grid`     | Shared 6-column relic slot grid (card.css); clicking a cell opens the modal anchored |
| `.equip-slot-cell`     | Individual relic slot; `.active` shows equipped relic set icon                       |
| `.build-prefs-display` | Shared Target Build readout (card.css)                                               |

```html
<div class="game-card">
  <div class="game-card-header">
    <div class="game-card-overlay"></div>
    <img class="game-card-image" src="..." alt="" />
    <div class="game-card-controls">
      <div class="game-card-controls-top">
        <button class="favorite-btn">★</button>
        <button class="remove-btn">✕</button>
      </div>
      <div class="game-card-controls-bottom">
        <div class="game-card-badges">
          <span class="game-badge element-badge element-ice">Ice</span>
          <span class="game-badge path-badge path-the-hunt">The Hunt</span>
        </div>
        <div class="hsr-overlay-right">
          <div class="build-readout">…</div>
          <button class="edit-toggle-btn">✎</button>
        </div>
      </div>
    </div>
  </div>
  <div class="game-card-body is-editing">
    <h3 class="game-card-name">Seele</h3>
    <div class="game-card-static-summary">
      <div class="game-card-static-summary-inner">
        <div class="game-card-static-stats">
          <span class="stat-chip">Lv 80</span>
          <span class="stat-chip">Relics 6/6</span>
        </div>
        <div class="game-card-static-line">Glamoth 4 · Space Sealing 2</div>
      </div>
    </div>
    <div class="game-card-edit-body">
      <div class="game-card-edit-body-inner">
        <div class="equip-slot-grid">
          <div class="equip-slot-cell active"><img class="equip-slot-img" src="..." alt="" /></div>
        </div>
      </div>
    </div>
  </div>
</div>
```

**Tokens used:** `--color-hsr-path-*`, `--color-hsr-element-*`, `--color-score-grade-*` (via the shared `ScoreBadge`), `--shadow-card-hover`, `--shadow-inset-glow`, `--border-radius-lg`, `--typography-font-size-2xl`, `--color-ui-danger`

---

### CharacterCard (N2E — Neverness to Everness)

`src/pages/neverness-to-everness/components/CharacterCard.tsx` | `CharacterCard.css`

Roster card for a Neverness to Everness character. Same canonical skeleton + collapse
mechanism as the others; game-unique parts are esper/arc badges, awakening + arc-tier
toggles, and a clickable cartridge slot.

**Header badges:** `.esper-badge` (`esper-anima`, `esper-chaos`, …) and `.arc-badge`
(`arc-gas`, `arc-liquid`, …). `.character-overlay-right` groups the cartridge score
badge + edit toggle.

**Collapsed summary:**

- `.game-card-static-stats` — `StatChip`s for `Lv {n}` and `A {n}/6` (awakening),
  each colored by `getProgressStyle`. The cartridge score appears only as the header
  `ScoreBadge` — no score chip.
- `.game-card-static-line` — selected arc name + equipped cartridge digest (gradient
  tint; `—` via `.no-equip` when empty).

**Edit body:**

| Class                     | Description                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `.awakening-row`          | Wrapper for the awakening `.toggle-btn` row                                                   |
| `.arc-tier-row`           | Wrapper for the arc-tier `.toggle-btn.compact` row                                            |
| `.cartridge-slot`         | Clickable slot (inside a "Cartridge" `ProgressSection`) that opens the cartridge editor modal |
| `.cartridge-rarity-badge` | S/A/B rarity pill (`rarity-s` / `rarity-a` / `rarity-b`)                                      |

Awakening/arc-tier buttons use the canonical `.toggle-btn` (`.compact` for arc tier),
the level + arc controls are the shared `LevelSlider` / `Select`, and the Target
Build readout renders in a `ProgressSection` via the shared classes in `card.css`
(`.build-prefs-display`, `.prefs-display-grid`, …). Only the layout wrappers above
are game-local.

**Esper badge colors:** `--color-n2e-esper-anima/chaos/cosmos/incantation/lakshana/psyche`
**Arc badge colors:** `--color-n2e-arc-gas/liquid/plasma/solid/condensate`
**Tokens used:** `--color-n2e-rarity-*`, `--color-score-grade-*` (via the shared `ScoreBadge`), `--shadow-card-hover`, `--shadow-inset-glow`, `--border-radius-lg`, `--color-ui-danger`

---

### ArcanistCard (Reverse: 1999)

`src/pages/reverse1999/components/ArcanistCard.tsx` | `ArcanistCard.css`

Roster card for a Reverse: 1999 Arcanist. Same canonical skeleton + collapse mechanism;
richer edit mode with portrait levels, resonance, euphoria, psychube, and amplification.

**Header badges:** `.afflatus-badge` (`afflatus-star`, `afflatus-plant`, …) and
`.damage-badge` (`damage-mental` / `damage-reality`).

**Collapsed summary:**

- `.game-card-static-stats` — `StatChip`s for `Lv {n}`, `P{n}` (portrait), `R{n}`
  (resonance), and `E{n}` (euphoria, when unlocked), each colored by `getProgressStyle`.
- `.game-card-static-line` — equipped psychube name + level + amplification (gradient
  tint; `—` via `.no-psychube` when nothing equipped).

**Edit body:**

| Element                      | Canonical class used                               |
| ---------------------------- | -------------------------------------------------- |
| Portrait buttons (P0–P5)     | `.toggle-btn` (+ `.portrait-reset` modifier on P0) |
| Euphoria buttons (E0–E4)     | `.toggle-btn`                                      |
| Amplify buttons (A1–A5)      | `.toggle-btn.compact`                              |
| Resonance / psychube sliders | `.level-slider`                                    |
| Psychube dropdown            | `.game-select`                                     |

All controls use the canonical primitives from `controls.css`; the only R1999-local
control rules are the `.portrait-reset` modifier and the `.portrait-row` /
`.euphoria-row` layout wrappers. The amplify row is a bare `.section-sublabel` +
`SegmentedButtons` inside the Psychube `ProgressSection` (column flow, full-width),
matching N2E's Arc "Tier" sub-control.

```html
<div class="game-card">
  <div class="game-card-header">
    <div class="game-card-overlay"></div>
    <img class="game-card-image" src="..." alt="" />
    <div class="game-card-controls">
      <div class="game-card-controls-top">
        <button class="favorite-btn">☆</button>
        <button class="remove-btn">✕</button>
      </div>
      <div class="game-card-controls-bottom">
        <div class="game-card-badges">
          <span class="game-badge afflatus-badge afflatus-star">Star</span>
          <span class="game-badge damage-badge damage-reality">Reality</span>
        </div>
        <button class="edit-toggle-btn">✎</button>
      </div>
    </div>
  </div>
  <div class="game-card-body is-editing">
    <h3 class="game-card-name">Vertin</h3>
    <div class="game-card-static-summary">
      <div class="game-card-static-summary-inner">
        <div class="game-card-static-stats">
          <span class="stat-chip">Lv 60</span>
          <span class="stat-chip">P2</span>
          <span class="stat-chip">R10</span>
        </div>
        <div class="game-card-static-line">His Bounden Duty · Lv 60 · A5</div>
      </div>
    </div>
    <div class="game-card-edit-body">
      <div class="game-card-edit-body-inner">
        <div class="portrait-row">
          <button class="portrait-btn active">P0</button>
          <button class="portrait-btn">P1</button>
        </div>
        <input type="range" class="resonance-slider" min="1" max="10" />
      </div>
    </div>
  </div>
</div>
```

**Afflatus badge colors:** `--color-r1999-afflatus-plant/star/beast/mineral/intellect/spirit`
**Damage badge colors:** `--color-r1999-damage-mental/reality`
**Tokens used:** `--shadow-card-hover`, `--shadow-inset-glow`, `--border-radius-lg`, `--typography-font-size-2xl`, `--color-ui-danger`

---

### PartyCard (HSR)

`src/pages/honkai-star-rail/components/PartyCard.tsx` | `PartyCard.css`

Team composition card showing 4 member slots with element-colored circular avatars.

```html
<div class="party-card">
  <div class="party-card-header">
    <h3 class="party-name">My Team</h3>
    <div class="party-actions">
      <button class="edit-btn">✎</button>
      <button class="delete-btn">✕</button>
    </div>
  </div>
  <div class="party-notes">Optional notes text</div>
  <div class="party-members">
    <div class="member-slot">
      <div class="member-avatar element-ice">
        <img src="..." alt="" />
      </div>
      <span class="member-name">Seele</span>
    </div>
    <div class="member-slot empty">
      <div class="empty-slot-placeholder">+</div>
    </div>
  </div>
</div>
```

**Tokens used:** `--color-hsr-element-*` (avatar border/glow), `--shadow-lg`, `--border-radius-lg`, `--typography-font-size-xl2`

---

### PartyCard (Reverse: 1999)

`src/pages/reverse1999/components/PartyCard.tsx` | `PartyCard.css`

Similar to HSR PartyCard but adds a tier banner. Favorite button included.

| Class                 | Description                               |
| --------------------- | ----------------------------------------- |
| `.party-tier-banner`  | Full-width colored banner at card top     |
| `.tier-banner-S-plus` | Orange tier banner — `--color-tier-splus` |
| `.tier-banner-S`      | Gold tier banner — `--color-tier-s`       |
| `.tier-banner-A`      | Blue tier banner — `--color-tier-a`       |
| `.tier-banner-B`      | Green tier banner — `--color-tier-b`      |

```html
<div class="party-card">
  <div class="party-tier-banner tier-banner-S">S</div>
  <div class="party-card-header">
    <h3 class="party-name">My Lineup</h3>
    <div class="party-actions">
      <button class="favorite-btn">★</button>
      <button class="edit-btn">✎</button>
      <button class="delete-btn">✕</button>
    </div>
  </div>
  <div class="party-members">
    <!-- 4 member slots -->
  </div>
</div>
```

**Tokens used:** `--color-tier-*`, `--shadow-lg`, `--border-radius-lg`

---

### PartiesTab (shared pattern)

`src/pages/honkai-star-rail/components/PartiesTab.tsx`
`src/pages/reverse1999/components/PartiesTab.tsx`

Tab content container for the Lineups view. Header with create button, responsive grid of PartyCards, empty state.

```html
<div class="parties-tab">
  <div class="parties-header">
    <h2>Lineups</h2>
    <button class="primary-action">Create New Lineup</button>
  </div>
  <div class="parties-grid">
    <!-- PartyCard items -->
  </div>
  <!-- empty state -->
  <div class="empty-state">No lineups yet. Create one above.</div>
</div>
```

---

### RelicEditorModal (HSR)

`src/pages/honkai-star-rail/components/RelicEditorModal.tsx` | `RelicEditorModal.css`

Two-tab modal covering **all six relic slots** in one open (the multi-slot editor
pattern shared with P5X's `RevelationEditorModal`). Opened from the card's relic
grid; the clicked slot's card scrolls into view (`anchorSlot`).

**Tab 1 — Equip Relics:** one `.equip-slot-card` per slot (Head/Hands/Body/Feet/
Sphere/Rope), each with a set `Select` filtered by slot family (`1*` relic sets /
`3*` planar sets), a main-stat `Select` (read-only `.readonly-stat` for the fixed
Head/Hands mains), and a `SubStatList`. Choosing the set's "None" option clears
that slot; the footer has only "Done" (no un-equip button).

**Tab 2 — Build Preferences:** the complete preference surface — main-stat
`PreferenceChain`s for all four variable slots together, the global substat
chain, preferred relic/planar set `Select`s, and `BuildComments`.

```html
<div class="modal-content relic-editor">
  <div class="modal-tabs">
    <button class="tab-btn active">Equip Relics</button>
    <button class="tab-btn">Build Preferences</button>
  </div>
  <div class="relic-editor-body">
    <div class="equip-slot-card" data-slot="body">
      <div class="equip-slot-header">Body</div>
      <div class="form-group">
        <label>Relic Set</label>
        <select class="game-select">
          ...
        </select>
      </div>
      <div class="substats-section">
        <div class="substat-row">
          <select class="substat-type">
            ...
          </select>
          <button class="remove-substat">✕</button>
        </div>
      </div>
    </div>
    <!-- … five more slot cards … -->
  </div>
</div>
```

**Tokens used:** `--color-brand-primary`, `--color-ui-danger`, `--color-ui-border`, `--typography-font-size-base`, `--border-radius-md`, `--spacing-md`
