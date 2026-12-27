# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 In `jonzone-supabase`, add `YYYYMMDD000000_game_add_n2e_abilities_maxed.sql` with
      `ALTER TABLE n2e_tracked_characters ADD COLUMN abilities_maxed BOOLEAN NOT NULL DEFAULT false;`,
      open a PR there, and verify its CI (`scripts/check-migrations.sh`) passes.
- [x] 1.2 Apply the migration to the shared Supabase project and verify the column exists on
      `n2e_tracked_characters` with default `false`.

## 2. Domain language

- [x] 2.1 In `CONTEXT.md`, add an **Abilities (N2E)** term: the four combat abilities (Basic Attack,
      Redirect Skill, Ultimate, Support Skill) tracked together as the `abilitiesMaxed` flag; Passive
      Skills, the peculiarity, Life Skills and the breakthrough cap are not tracked; never called
      "skills" in N2E specs. Update the N2E games-table row to mention abilities. Verify with
      `npm run format:check`.

## 3. Data and persistence

- [x] 3.1 `src/types.ts`: add `abilitiesMaxed: boolean` to `N2ETrackedCharacter` and
      `abilitiesMaxed?: boolean` to `N2ECharacterPatch`. Verify with `npx tsc -b`.
- [x] 3.2 `characterService.ts`: add `abilitiesMaxed: 'abilities_maxed'` to the column map,
      `abilities_maxed: false` to insert defaults, `abilities_maxed` to the select, and
      `abilitiesMaxed: !!row.abilities_maxed` to `fromRow`. Extend `characterService.test.ts` (load
      mapping, insert default, patch key mapping) and verify it passes.
- [x] 3.3 `useCharacters.ts`: add `toggleAbilitiesMaxed = makeFieldUpdater('abilitiesMaxed')`,
      return it, and set `abilitiesMaxed: false` in the add default. Extend `useCharacters.test.ts`
      (optimistic set plus queued write, add default `false`) and verify it passes.

## 4. Card UI

- [x] 4.1 `CharacterCard.tsx`: add an `onToggleAbilities` prop; add an `Abilities ✓/✗` `StatChip`
      after `A x/6` and before `Modules`, coloured by `getProgressStyle(abilitiesMaxed ? 1 : 0, 0, 1)`;
      add an "Abilities" `ProgressSection` with a `ConfirmCheckbox` labelled "Abilities Maxed" between
      Awakening and Arc, outside the Console group.
- [x] 4.2 `N2ePage.tsx`: pass `onToggleAbilities={toggleAbilitiesMaxed}` to the card. Update any
      card stories or fixtures that build an `N2ETrackedCharacter` so `npx tsc -b` passes.
- [x] 4.3 `CharacterCard.test.tsx`: assert the chip shows `✓`/`✗`, the confirm flow fires
      `onToggleAbilities`, the edit-body order is Level, Awakening, Abilities, Arc, Console, and the
      Console contains no Abilities toggle. Verify the suite passes.

## 5. Priority

- [x] 5.1 `priorityGaps.ts`: add `flagGap('abilities', 'Abilities', (c) => c.abilitiesMaxed)` before
      the modules rule, and set the glance order to `['abilities', 'modules', 'cartridgeScore']`.
- [x] 5.2 `priorityGaps.test.ts`: add "abilities pending opens exactly one gap" and update any
      fully-maxed fixture to set `abilitiesMaxed: true`. Update the N2E entry in
      `src/components/priority/glanceOrder.test.ts` to `['abilities', 'modules', 'cartridgeScore']`
      and add the abilities-before-modules tile case. Verify both suites pass.

## 6. Verify

- [x] 6.1 Run `npm test`, `npm run lint`, `npm run format:check` and `npx openspec validate --all`.
      All pass. Also rerun `npm test` with `.env.local` moved aside, as CI has no Supabase URL.
- [x] 6.2 Manually verify in the N2E page: the Abilities section sits between Awakening and Arc;
      toggling it flips the summary chip and survives a reload; the chip row does not wrap at a
      narrow card width; the Priority view and compact roster tile show the Abilities gap until it is
      maxed.

## Workflow follow-up

- Merge the game-tracker change only after task 1.2 is live.
- Archive the change with `/opsx:archive` after merge.
