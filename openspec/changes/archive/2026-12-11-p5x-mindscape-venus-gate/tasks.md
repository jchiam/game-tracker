# Tasks

## 1. Database migration (`jonzone-supabase`)

- [x] 1.1 Add `supabase/migrations/YYYYMMDD000000_game_p5x_mindscape_venus_gate.sql` per design D2 (drop the CHECK, remap `2` → `3`, re-add `CHECK 0..3`). Verify: replay the full migration history on a throwaway `postgres:16` container; `\d p5x_tracked_thieves` shows the new CHECK; a seeded row at `2` becomes `3`, a row at `1` stays `1`, and inserting `4` fails.
- [x] 1.2 Open the `jonzone-supabase` PR. Verify: its CI (`scripts/check-migrations.sh`) passes. Applying to Supabase is done by the user, before task 4.1.

## 2. Field range (hook + types)

- [x] 2.1 Widen `mindscapeProgress` to 0–3: update the comment in `src/types.ts`, and set the clamp in `useThieves.ts` to `clamp: [0, 3]`. Verify: a `useThieves.test.ts` case shows that `updateMindscapeProgress(id, 3)` persists `3` and `updateMindscapeProgress(id, 4)` clamps to `3`.

## 3. Card + filter facet

- [x] 3.1 In `ThiefCard.tsx`:
  - `MINDSCAPE_OPTIONS` becomes `Outer` / `Inner` / `💎 Venus` (values 1–3).
  - The readout and summary chip come from per-value lookups (design D4).
  - The gradient becomes `getProgressStyle(v, 0, 3)`.
  - Update the two-milestone comment.

  Verify: `ThiefCard.test.tsx` covers:
  - chips `MS O` / `💎 Gated` / `MS ✓` at 1 / 2 / 3, and none at 0;
  - readouts `Outer` / `Venus-gated` / `Maxed`;
  - selecting each option calls the updater with 1 / 2 / 3;
  - deselecting calls it with 0.

- [x] 3.2 In `P5xPage.tsx`, the Mindscape facet becomes `No Outer` / `Inner pending` / `💎 Venus-gated` (`=== 0` / `=== 1` / `=== 2`) with the spec's no-match copy. Update the facet doc comment. Verify: `P5xPage.test.tsx` covers:
  - the facet trio renders in the editor as one joined segment;
  - each chip's predicate;
  - three-way exclusivity;
  - the `💎 Venus-gated` held-card ghost tag;
  - `No Venus-gated thieves found.`
- [x] 3.3 Check the three-chip Mindscape segment at 375px in the filter editor (Storybook `FilterEditorOpen` with the trio, or the live app). Verify: no horizontal overflow of `.filter-editor-body`. Update the `RosterPageLayout.stories.tsx` P5X fixture to the trio. (The trio overflowed by 27px, so labels now stack on phones per design D6. The e2e `tests/roster-filter-editor.spec.ts` asserts there is no overflow and that labels stack.)
- [x] 3.4 Separate stacked facets on phones (design D6): tighten each label to its chips, and add a wider gap plus a hairline divider between facets. Verify: an e2e test at 375px shows that every facet after the first has a top border, and the gap between facets is larger than the gap between a label and its chips.

## 4. Integration and docs

- [x] 4.1 After the migration is applied (1.2), run `npm run format:check && npm run lint && npm test && npm run build && npm run test:e2e` and `npx openspec validate --all`. Then, signed in, set a Thief to each of 0–3 and reload. Verify: values persist, chips and readouts match design D4, and the filter trio narrows correctly.
- [x] 4.2 At archive, edit the Purpose of `openspec/specs/p5x-thief-detail/spec.md` (it currently says "Mindscape progression (ordered 0–2 …)") to describe 0–3 with the Venus gate. Verify: `npx openspec validate --all` passes and the Purpose matches the field requirement.
