# Design

## Context

See proposal.md for motivation. Current state that shapes the approach:

- `buildPriority(parties, tracked, rules)` in `src/utils/buildPriority.ts` is a pure derivation, computed per render, that yields tier groups of rows. Nothing is stored.
- A `GapRule` is `{ id, isOpen, label, icon? }`. Three helpers build most rules: `levelGap`, `scoreGap`, `flagGap`.
- `flagGap` covers two unlike cases: a finite investment flag (HSR `Traces`, N2E `Modules`, AE `Skills`, CZN `Potential`) and a missing-equipment flag (`No Light Cone`, `No Weapon`, …).
- Gate-item rungs are hand-written rules whose `icon` returns a value only at the gated rung (ZZZ `skills`, P5X `skills` and `mindscape`).
- Every roster-modality page already calls `useParties` at page level and passes parties to `PriorityView`, so the Roster view has the data.
- `RosterPageLayout` owns the roster view's chrome and already receives `search.value` and `filters.activeCount`.
- Row activation in `PriorityView` goes through the view hook's `openEntity`, which sets the search to the entity's name.

## Goals / Non-Goals

**Goals:**

- One brief implementation for all eight roster-modality games; a game contributes nothing beyond its existing `PriorityViewConfig`.
- Gap Kind expressed in the rule table, mostly by helper defaults, so a rule file still reads as a table.
- Priority view output byte-for-byte unchanged.

**Non-Goals:**

- Activity-first grouping ("farm relics: 4 characters"). Considered in exploration and rejected in favour of entity-first.
- Day-of-week stage schedules. The app has no schedule data.
- A cross-game brief on the selection page. It would need every game's roster and parties loaded up front.
- Any stored preference (collapse state, row count, dismissal).
- Changing the Priority view's ordering to match the brief's.

## Decisions

### D1. Gap Kind is a per-entity function with a derived default

`GapRule` gains optional `kind?: (entity) => GapKind` where `GapKind = 'finite' | 'rng' | 'blocked'`. Resolution when the rule is open:

1. `rule.kind(entity)` when declared;
2. otherwise `'blocked'` when `rule.icon?.(entity)` returns an icon;
3. otherwise `'finite'`.

The resolution is one exported function, `gapKind(rule, entity)`, which `buildPriority` calls and the per-game rule tests call directly, so a test asserts the same resolution the view uses.

Step 2 means the three hand-written gate-item rules need no edit: the icon is already present exactly at the gated rung, so "has a gate icon" and "blocked" cannot drift apart.

_Alternative: a static `kind` field per rule._ Rejected: ZZZ `skills` and P5X `skills` / `mindscape` are blocked at one rung and finite at the others.

_Alternative: a boolean `grindable`._ Rejected: the brief ordering needs to tell finite from rng.

### D2. Helper defaults carry the kind; a new helper names missing equipment

- `levelGap`: no `kind` (resolves `finite`).
- `scoreGap`: `kind: () => 'rng'`.
- `flagGap`: no `kind` (resolves `finite`). Stays the helper for investment flags.
- New `equipGap(id, label, equipped)`: same shape as `flagGap`, `kind: () => 'blocked'`. The "No X" rules move to it (seven files; P5X has none).
- One hand-written rule declares a kind itself: Silver Palace `implementSet` is `kind: () => 'rng'`. It is no score rule, so no helper covers it, but the right set is a drop: farmable and open-ended, like a score. SP `implements` (slots filled) is a `levelGap` and resolves `finite`.

_Alternative: a `kind` argument on `flagGap`._ Rejected: a positional `'blocked'` on nine call sites reads worse than a helper whose name says what the rule is, and a forgotten argument silently resolves `finite`.

### D3. `PriorityGap` carries the resolved kind; the brief is a second pure function over `buildPriority` output

`buildPriority` resolves `kind` while it builds each `PriorityGap`. A new `buildGrindBrief(groups, limit = 3)` in the same file takes the groups `buildPriority` returns and:

1. for each row, keeps gaps whose kind is not `blocked`; drops the row when none remain;
2. sorts inside each tier group by: has a `finite` gap (first), farmable-gap count ascending, favorites, name;
3. concatenates groups in tier order and takes the first `limit`.

Tier grouping, membership, party names, and the open-gap pass are reused, not restated. `PriorityView` ignores `kind`.

_Alternative: a `mode` parameter on `buildPriority`._ Rejected: two orderings behind one flag make both harder to test, and the Priority view's contract must not move.

### D4. `GrindBrief` is a shared component; `RosterPageLayout` owns placement and the hide rule

`src/components/priority/GrindBrief.tsx` takes the same `config`, `parties`, `entities`, `onOpenEntity` as `PriorityView`, plus `onOpenPriority`. It calls `buildPriority` then `buildGrindBrief` and returns `null` when there are no rows.

`RosterPageLayout` gains one optional prop, `brief?: ReactNode`, rendered between the toolbar and the roster grid only when all hold: roster view, signed in, auth settled, roster loaded without error, `hasTracked`, `search.value` is empty, and `filters?.activeCount` is zero or absent. The page passes `undefined` while parties are loading or failed.

The layout owns the search/filter rule because it already holds both values; putting it in each page would repeat it eight times.

_Alternative: render inside the `cards` slot per page._ Rejected: the brief would sit inside `.roster-grid` and take the no-match / empty ladder with it.

### D5. Brief hides during search and filters

The roster under a search or filter is a narrowed working set; a brief of unrelated entities above it is noise. It also covers the open-from-brief flow: `openEntity` sets the search, the brief disappears, and the opened card is the first thing under the toolbar.

### D6. No empty, loading, or error surface

The brief is an addition to a view that already has its own ladder. When it has nothing to say it renders nothing; the Priority view remains the place that explains "no parties yet" and reports a failed parties load.

### D7. Row is a trimmed Priority row

Reuses `.priority-row`'s structure (face, name, `StatChip` gaps) with a tier badge in place of the rank number and without the party names. Styles go in a new `GrindBrief.css` using existing tokens; rules shared with `PriorityView.css` are reused, not re-declared.

## Risks / Trade-offs

- [Brief order differs from Priority order: the brief's first entity may be rank 4 in the tab] → The strip links to the Priority view and shows the tier, not a rank number, so no two numbers disagree.
- [An rng-only entity can hold a brief place once finite work in its tier is done] → Bounded for score rules: `set-equipment-pass-grade` closes a score gap at grade A, so such a row leaves once gear is good enough. The SP Implement set gap has no grade and stays until the first preferred set is equipped. Finite-first keeps either from masking finite work.
- [A new hand-written rule forgets `kind` and resolves `finite`] → `finite` is the safe default for a brief (shows work rather than hiding it); each game's `priorityGaps.test.ts` asserts the kind of every rule.
- [Brief pushes roster cards down on small screens] → Three compact single-line rows; hidden under search/filter. Verify at mobile width in the story and e2e.
- [Extra `buildPriority` pass on every roster render] → Same cost the Priority tab already pays, over party members only. Memoize in `GrindBrief` on `parties` / `entities` identity only if profiling shows a problem.
- [Edits made in a card change the brief while the user is mid-gesture] → The brief is hidden whenever a search is active, which covers the open-from-brief flow. An edit made with no search active can reorder the brief; it is a read-only strip, so no control moves under the pointer.

## Open Questions

- Strip heading text: "Grind Next" (working label), "Up Next", or "Today". Copy only; affects one string and its tests.
