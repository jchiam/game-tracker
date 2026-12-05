# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 Add `supabase/migrations/20261205000000_game_p5x_mindscape_core.sql` in `jonzone-supabase`: `ADD COLUMN mindscape_core_progress SMALLINT NOT NULL DEFAULT 0 CHECK (mindscape_core_progress BETWEEN 0 AND 5)`, then `DROP CONSTRAINT p5x_tracked_thieves_level_check` and re-add it as `CHECK (level >= 1 AND level <= 100)`; verify by applying the full migration history to a throwaway `postgres:16` container (RPC harness) and checking that level 100 and progress 5 insert, while level 101 and progress 6 are rejected

## 2. Model, service, hook

- [x] 2.1 Add `mindscapeCoreProgress` to `P5xTrackedThief` and `P5xThiefPatch` in `src/types.ts`, and set `hasMindscapeCore`/`mindscapeCoreProgress` in every P5X test fixture that needs it; verify `npm run build` typechecks
- [x] 2.2 Wire `mindscapeCoreProgress` ↔ `mindscape_core_progress` in `thiefService.ts` (`THIEF_COLUMNS`, `insertDefaults` 0, `select`, `fromRow` `?? 0`); verify service tests cover the load mapping and insert default
- [x] 2.3 In `useThieves.ts` add the default and `makeFieldUpdater('mindscapeCoreProgress', { clamp: [0, 5] })`, and widen the level clamp to `[1, 100]`; verify hook tests for both clamps and the default
- [x] 2.4 Add the pure `p5xLevelCap` helper in `src/utils/` with tests: 80/80/90/100/100/100 across stages 0–5 for an eligible Thief, and 80 for an ineligible one at stage 3

## 3. Card

- [x] 3.1 Level section: readout `{level} / {cap}` with the `⚠` + title when over cap, slider `max = max(cap, level)`, chip and slider gradient over `[1, cap]`; verify `ThiefCard` tests for the 85/90 readout, the 95/80 flag, and the slider max of 95
- [x] 3.2 Mindscape Core section (eligible only, five options, deselect to 0) and the `Core {n}` / `Core ✓` chip after the Mindscape chip; verify `ThiefCard` tests for shown/hidden, select → 3, deselect → 0, chip labels, chip absent at 0 or ineligible, and the new chip order
- [x] 3.3 Wire `onUpdateMindscapeCoreProgress` from `P5xPage` to the card; verify the page test passes the handler
- [x] 3.4 Add the "Core" filter facet (`one` mode, after Mindscape) in `P5xPage.tsx` with `Not activated` and `Unfinished` and their no-match copy; verify page tests for the five-row order, each chip's predicate, ineligible thieves never matching, and mutual exclusion
- [x] 3.5 Run the app and check, at the narrowest grid card width, that a card with all seven chips still fits the two-line reserve and that the five-option row and the five-row filter block read cleanly; if either fails, pause and apply the fallback in design.md Risks

## 4. Docs

- [x] 4.1 Update the Mindscape Core entry in `CONTEXT.md` to name `mindscapeCoreProgress`, its 0–5 stages and the derived level cap; verify `npm run format:check`

## 5. Integration and deploy gate

- [x] 5.1 Run `npx openspec validate --all`, `npm run lint`, `npm run format:check`, `npm test`, and `npm run build`; verify all pass
- [x] 5.2 Deploy gate: the 1.1 migration is applied to the shared Supabase project before the app PR merges; verify the column and the 1..100 constraint exist in the live schema
