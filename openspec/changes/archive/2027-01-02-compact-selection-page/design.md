# Design

## Context

See proposal.md for motivation. Constraints that shape the approach:

- `SelectionPage` sets `minHeight: 100vh` and `padding: var(--spacing-xl)` as inline styles, so no stylesheet rule can tighten them at phone width.
- Card styles live in `src/index.css`; grid and hero styles live in `SelectionPage.css`, which loads after it.
- Cover framing is set per game by `.selection-card-header.bg-{game}-sel .game-character-image`. Endfield has no such rule and falls back to `object-fit: contain`.
- `COMPACT_ROSTER_MAX_WIDTH` (640) in `src/config/layout.ts` is the phone breakpoint for game pages.

## Goals / Non-Goals

**Goals:**

- One DOM for both layouts, so the sign-in redirect, prefetch, and heading structure stay shared.
- The same breakpoint and column count as the compact roster.

**Non-Goals:**

- Widths from 641px up, including portrait tablets that still get one column.
- Shrinking the stacked navbar, which every page shares.
- Pinned or last-played games. `GAMES` is already ordered most-played first.
- Smaller cover files for phones.

## Decisions

**CSS media query, not a `useMediaQuery` branch.** The roster swaps components because a tile and a card behave differently. Here both are the same button, so a `@media (max-width: 640px)` block in `SelectionPage.css` is enough. CSS cannot import the constant, so a comment names `COMPACT_ROSTER_MAX_WIDTH`, as the two must match.

**Covers, not switcher icons.** Three of the icons (`r1999`, `ae`, `n2e`) are 50x50 and would blur at tile size on a phone. Covers are at least 1024px wide and already framed per game.

**4:3 cover area, not square.** Most covers are landscape, so 4:3 crops less than a square. It also saves about 28px per row, which helps all roster tiles fit on a 390x844 screen.

**Inline styles move to CSS.** Use a `.main-content.selection-content` rule holding today's values, overridden in the phone block. Two classes outrank the `.main-content` rule in `App.css` at 768px and below, so widths from 641px to 768px keep their current padding. The phone block also drops `min-height: 100vh`, which would force a scroll below the navbar.

**Scope overrides under `.selection-content`.** This outranks the base card rules in `index.css` but not the three-class per-game framing rules, which should win. A phone rule of `object-fit: cover` on `.selection-content .game-character-image` therefore only affects games without their own framing, currently Endfield.

**Names wrap and never truncate.** Long names such as "Persona 5: The Phantom X" need two lines at about 114px. Grid rows stretch, so tiles in a row stay equal in height.

**Sign-in hint is always in the signed-out DOM and hidden above 640px.** `SelectionPage` renders it when there is no session. Its wording differs from "Requires Login" so the existing badge queries still match only badges. `display: none` keeps the unused variant out of the accessibility tree at either width.

**`auto-fill` instead of `auto-fit` above 640px.** The spec has always required a lone card to keep one column's width, but `auto-fit` collapses the empty columns and stretches it across the row. `auto-fill` keeps them. Sections that fill a row look the same under either, and the three-column cap still holds.

## Risks / Trade-offs

- [Covers composed for a wide card may be hard to read at 114px] -> Check all nine at 390px. Where one fails, add a phone-width `object-position` for that game.
- [A long single word could overflow a tile at 360px] -> Check at 360px and allow `overflow-wrap`.
- [Mobile browser toolbars reduce visible height, so the Collections row can fall below the fold] -> Accepted. The requirement covers the roster tiles at 390x844 only.
- [Phones still download full-size covers, about 1.6MB in total] -> Unchanged from today.
