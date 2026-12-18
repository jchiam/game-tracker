# Domain Language

Canonical glossary of the domain concepts used across this codebase, its openspec specs, and its documentation. Definitions live here; operational instructions (commands, code conventions, testing, guard rails) live in [`CLAUDE.md`](CLAUDE.md). When a term below is used in code review, specs, or architecture discussion, it means exactly what this file says.

## The Games

| Game                     | Short ID | Directory name          | Primary entity noun | Game-specific concepts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------ | -------- | ----------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Honkai Star Rail         | `hsr`    | `honkai-star-rail`      | **character**       | Relics (equippable, with substats), build preferences, relic scoring                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Zenless Zone Zero        | `zzz`    | `zenless-zone-zero`     | **agent**           | Mindscape (M0–M6), Core Skill (cumulative A→F rungs, A first and F max; 0 = unenhanced), aggregate skill progress (ordered 0–2: Lv11 cap, then Pass-maxed to Lv12 — with a Pass-gated derived state at 1, waiting on **Hamster Cage Passes**), specialty + exact-element taxonomy (open strings); 3-slot parties + party-level Bangboo Companion Slot                                                                                                                                                                                                                                                            |
| Chaos Zero Nightmare     | `czn`    | `chaos-zero-nightmare`  | **combatant**       | Level 1–62 (base cap 60 + 2 from Unconscious Awakening; no per-combatant cap tracking), Manifest Ego (single rung 0–6, shown T0–T6), Potential as one attained boolean (HSR traces shape; nodes not tracked), class + attribute taxonomy (open strings in display spelling), `faction` catalog-only and not surfaced; 3-slot parties with tier + favorite; one equipped **Partner** per combatant (see Partner) with a preferred-Partners ranking; six equipped **Memory Fragments** per combatant (see Memory Fragment) with a **Set** composition target, main/substat chains, and a blended build score       |
| Silver Palace            | `sp`     | `silver-palace`         | **character**       | Level 1–80, **Psyche** (duplicate rank 0–6, shown P0–P6), Reactor Attribute + **Identity** taxonomy (open strings), `combatStyle` catalog-only and not surfaced; one equipped **Motive** per character (see Motive) with a preferred-Motives ranking; an **Avatar Variant** choice for the Detective; 4-slot parties with tier + favorite; both catalogs are seed-generated (see Update Pipeline)                                                                                                                                                                                                                |
| Reverse: 1999            | `r1999`  | `reverse1999`           | **arcanist**        | Psychubes, afflatus; parties support `tier` and favorite toggle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Persona 5: The Phantom X | `p5x`    | `persona-5-phantom-x`   | **thief**           | Awareness (A0–A6 duplicate ranks), Mindscape node tree (Outer/Inner — see Mindscape), bound Persona per thief (`personaName`), codename, Revelations + weapons                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Arknights: Endfield      | `ae`     | `arknights-endfield`    | **operator**        | Weapons; Phase-1 scope is roster + parties; weapon catalog is hand-authored (see Update Pipeline)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Neverness to Everness    | `n2e`    | `neverness-to-everness` | **character**       | Espers (`esperType` on each character), the Console (cartridge + cartridge preferences + modules), arcs; parties support `tier` and favorite toggle                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Digimon Virtual Pets     | `dgm`    | `digimon`               | **product**         | Collection modality (see Tracker Modality): one **Product** per release (`line`, `series`, `releaseYear`, `variants`, optional `guide`; `DGM_LINES` = distinct lines in catalog order), each with its colourway / regional **Variants**; a tracked product carries favorite, notes, per-variant state (Copies per Condition + a wishlist flag — see Ownership), and Game Progress item ids; the tracked set is the **collection**; second view is **Completion** (products, variants, and copies owned per line); no parties, equipment, or scoring; catalog and guides are seed-generated (see Update Pipeline) |

Each game is a self-contained module under `src/data/{game}/`, `src/services/{game}/`, `src/hooks/{game}/`, `src/pages/{game}/`, with shared code in `src/components/`, `src/lib/`, `src/utils/`, `src/types.ts`.

## Core Concepts

### Tracker Modality

The shape of tracking a registry entry offers, declared once per entry as `Game.modality` and described by the ordered `MODALITIES` registry in `src/lib/modalities.ts` (id, home-page section title, subtitle). Two modalities exist: **roster** — live-service gacha rosters (Catalog entities the player pulls, levels, equips, and slots into parties) — and **collection** — physical collectibles with an ownership state and a completion metric. The home page (`SelectionPage`) renders one titled section per populated modality and `GameSwitcher` groups its dropdown the same way, both through the single `gamesByModality()` helper; adding a third modality is one `MODALITIES` row plus entries that reference it. Modality changes vocabulary, not machinery: a collection-modality tracker's tracked set is its **collection**, but it is the roster of the shared Roster Persistence / `useRoster` / Roster View / Game Card Shell code, and its second view (`RosterPageLayout.secondView`) is a **Completion** view (owned / catalog per product line; wishlist rows never count) rather than a Party View. The registry entry type is still named `Game` for every modality.

### Catalog

The static, game-wide list of entities that _can_ be tracked: `src/data/{game}/{entities}.ts` exporting an interface plus a `const ALL_{ENTITIES}` array (e.g. `ALL_CHARACTERS`, `ALL_ARCANISTS`, `ALL_OPERATORS`). Catalogs are generated artifacts produced by the Update Pipeline and are never hand-edited — with one exception: the AE weapon catalog (`weapons.ts`) is hand-authored because no structured weapon source exists yet (absorbing it into the AE pipeline is tracked as tech debt). Catalogs store local `/assets/{game}/…` image paths, never CDN URLs.

### Tracked Entity

A catalog entity the user has added to their roster, i.e. a row in the game's `{game_prefix}_tracked_{entities}` Supabase table merged with its catalog entry. Represented by the `{Game}Tracked{Entity}` interfaces in `src/types.ts`. A DB row whose entity id has no catalog match is dropped on load. The set of a user's tracked entities for one game is the **roster**.

### Data-Flow Model

Static catalog arrays are merged at runtime with the user's DB rows → hook state (`use{Entities}` per game) → components. Hooks apply optimistic updates with rollback on error. All writes go through the service layer and are batched/debounced via the shared `usePendingSaves` hook (1000 ms); nothing bypasses it for DB mutations.

### Field Updater

The optimistic-update contract for one tracked-entity field or field group, implemented once in the shared `useRoster` hook (`src/hooks/useRoster.ts`). `applyPatch(id, patch)` owns the mechanics: optimistic state set, ref lookup, the no-`dbId` guard (rows whose insert is still in flight update locally only), and the debounced DB write via `queueUpdate` merged per row. `makeFieldUpdater(field, { clamp?, transform? })` is single-field sugar over it, so per-game hooks declare updaters as data — `makeFieldUpdater('level', { clamp: [1, 80] })` — and the genuine per-game facts (clamp bounds, normalization like weapon-preference dedupe) are visible config instead of being buried in copied bodies. Requires `updateEntity` in the roster config (the game's persistence `update` function). Updaters that read current state (N2E awakening slots) or write through `queueAction` (relics, preference chains) stay hand-written in the game hook. The contract is tested once against `useRoster`.

### Game Card Shell

The shared structural implementation of every game's roster card: `GameCardShell` in `src/components/GameCardShell.tsx`. It owns the header image (loading spinner, ImageKit resolution, ui-avatars fallback), the favorite/remove/edit-toggle controls with `{Verb} {EntityNoun}` button titles, and the summary ⇄ edit-body collapse mechanism — both collapse height budgets are measured from real content, never hardcoded per game. Game cards (`CharacterCard`, `ArcanistCard`, `OperatorCard`) are slot fillers over it: they pass badges, an optional header extra (score badge), summary chips, the equipment one-liner, and the edit sections, and keep only game-unique computation (scores, relic/cartridge/weapon displays). The UI-side sibling of the Party View: structure and controls are implemented and tested once against the shell; per-game card tests cover slot content and callback wiring.

### Tabbed Editor Shell

The shared N-tab editor modal scaffold: `TabbedEditorShell` in `src/components/TabbedEditorShell.tsx`. It owns the modal chrome, the `.modal-tabs` bar, the active-tab state (only the active tab's content renders), the top-scroll on tab change (skipped on first render), the `modal-body {modifier}` scroll region kept below the tab bar, and the "Done" footer with the active tab's optional `footerExtra` before it. Callers pass ordered `tabs` (`id`, `label`, `content`, `footerExtra?`) and an optional `initialTab`. A tab may be `disabled` (rendered disabled, never activates; `initialTab` falls back to the first enabled tab). The Equipment Editor Shell is its two-tab adapter; the Digimon product editor (a Variants tab plus one tab per Progress Track) composes it directly.

### Equipment Editor Shell

The shared structural implementation of every equipment editor modal: `EquipmentEditorShell` in `src/components/EquipmentEditorShell.tsx`, the Game Card Shell's modal-side sibling and a two-tab adapter over the Tabbed Editor Shell. It fixes the two-tab scaffold (the game's equip tab label plus the constant "Build Preferences"), the active-tab state (only the active tab's content renders), the body wrapper, and the "Done" footer, with an optional `equipFooterExtra` rendered before Done on the Equip tab only (N2E's Un-equip button). Games supply title, labels, class names (per-game CSS keys pass through), and the two tab bodies; the tab bodies themselves — slot cards, validation, set pickers — are genuinely per-game and deliberately not unified. The anchor-slot scroll lives in the shared `useScrollAnchor` hook (`src/hooks/useScrollAnchor.ts`), used inside the multi-slot games' equip bodies. The two-tab / Done-only-footer interaction contract (`shared-equipment-editor` spec) is enforced structurally: composing the shell is complying with it.

### Roster View

The view state of a game's roster page, implemented once in the shared `useRosterView` hook (`src/hooks/useRosterView.ts`): the Roster ⇄ second-view switch, the search term, the sort toggle, the add-modal visibility, the filter-chip state, and the memoized filtered roster. Config is the genuine per-game facts — the sort modes (key, button label, described phrase), the search placeholder, the add-button title, the plural entity noun, a one-line `filterRoster` adapter over the roster hook's `getFilteredRoster` (it receives the hook's composed predicate and must close over nothing chip-related), the live tracked array, and (filter-chip games only) the **Filter Chip** list with its accent colour. A Filter Chip is data — key, label, predicate, inactive tooltip, optional active tooltip, single-chip no-match copy (`RosterFilterChip`). Chips may be declared bare or nested under a **Chip Facet** (`RosterFilterFacet`): a labelled dimension with a `mode` — `any` (independent toggles) or `one` (radio-exclusive: activating a member deactivates its siblings in the same update, clicking the active member clears the facet). Inside an `any` facet a chip may be **exclusive**: activating it deactivates every sibling and activating any sibling deactivates it, while the non-exclusive siblings still intersect (`Psychube: None equipped │ Under Lv 60 · Under A5`); the layout divides exclusive chips from the rest. The chips render as a matrix — one `.filter-facet` row per facet (`role="group"`, label column shown only when the facet holds two or more chips, chips joined into one segmented pill for `one`; at 600px wide or narrower each label stacks above its chips and consecutive facets are separated by a wider gap plus a hairline divider, since a joined `one` pill never wraps) and one unlabelled row per run of consecutive bare chips — but only inside the **Filter Editor**, a `Modal` titled `Filters`; the page itself shows only the **Filter Summary Bar**. Across facets and bare chips composition is still AND, and a held card's ghost tag composes a labelled facet in front of the chip (`no longer matches Mindscape · Inner pending`). Every chip-declaring game, one row or many, gets the same two surfaces. The Filter Summary Bar sits below the roster controls and never changes height when the editor opens: a `Filters` button (applied count), one removable pill per applied chip in declaration order with its facet-composed label (`Weapon · Sub-5★ ×`, `Weapon · Under Lv 80 ×` — per chip, never merged per facet; bare chips show the label alone), and `Clear`; removing a pill or clearing applies immediately. The Filter Editor edits a **Filter Draft** — a copy of the applied chip set taken on open: chip toggles (with facet exclusivity) change only the draft and never re-project; the footer previews `{n} of {total} match` (the draft run through `filterRoster` over live entities with the current search); `Reset` empties the draft, `Cancel` / Esc / backdrop discard it, and `Apply` makes it the applied set — one projection change however many chips moved, and none at all when the draft equals the applied set. Applied state and draft are page-local. From the list the hook derives the flat chip list, the AND-composed predicate, `one`-facet exclusivity, the draft and its editor row descriptors and match count, the applied summary, the held-card ghost tag (`no longer matches {label}` of the first failing active chip, in declaration order), the no-match message (no chip → the game's default; one chip → its own copy or the generic; two or more → `No {nounPlural} match the active filters.`), and the `filters` descriptor. The hook returns `search` / `sort` / `add` / `filters` descriptors plus `noMatchMessage`, shaped exactly for `RosterPageLayout` — which renders the `.filter-bar` and the editor dialog itself — generating the sort button's label and `Sorted {x} — click to sort {y}` title from the configured modes, plus the `projection` release operations (Projection Stability). Applying the editor, removing a summary pill, and `Clear` are refresh-all release points; draft toggles are not. Pages keep only state that is truly game-specific (HSR's relic-editor target); they never hand-write chip state, predicate composition, held copy, no-match selection, or chip markup. Toggle cycling, title composition, chip derivation, memoization, and basis-projection semantics are tested once against the hook; page tests cover config wiring and rendering.

### Projection Stability

The design pattern keeping the roster grid stable under the user's hand, implemented once in `useRosterView`. The governing principle: grid changes caused by _adjusting the projection_ (applying the filter editor or removing a summary pill, search term, sort mode) apply immediately; changes caused by _editing an entity_ (sliders, steppers, equipment edits) are deferred to a Release Point — a card never evicts or reorders mid-gesture. Four terms:

- **Basis Snapshot** — the per-entity copy of its data against which membership and order are evaluated. The rendered card content always comes from live state (a held card's sliders keep working); only its grid position reflects the basis. Never render from the basis — a stale object makes controls snap back under the user's finger.
- **Held Card** — a card whose live data no longer matches the active predicate filter its basis still satisfies. It dims, desaturates, and wears a ghost tag naming the failed filter (`.is-held` + `.game-card-held-tag` in `card.css`), but stays fully interactive. A held card that matches again returns to normal with no release.
- **Release Point** — refreshes a basis to live data and re-projects. Per-entity: the ✓ edit-collapse (`GameCardShell.onEditCommit`), an equipment-editor modal closing, the favorite toggle (a completed intent — reorders instantly). All-entity: any projection change, roster view re-entry, DB reload. An evicting release plays the `card-exit` animation (`.is-exiting`) before the card unmounts.
- **Newly qualifying is deferred** — an entity edited _into_ matching an active filter appears only at its next basis refresh; in practice unreachable (only rendered cards are editable) and healed by any projection touch.

Load-bearing invariant: `useRoster.filterRoster` and each page's filter wrapper are referentially stable across entity edits (state reads go through `trackedRef` / an `entities` override) — the wrapper's identity changing _is_ a projection-change signal that refreshes all bases (as is a new applied chip set). Adding a state dep back to that chain silently defeats the whole mechanism.

### Roster Persistence

The config-driven factory `createRosterPersistence(config)` in `src/services/rosterPersistence.ts` — the single shared implementation of tracked-entity CRUD. Config supplies: table name, entity FK column, catalog array, patch-key→column map, insert defaults, own-table select string, and a `fromRow(row, base)` mapper. It produces `load` / `insert` / `remove` / `update` functions, and owns the `DB_ENABLED` early-return semantics (load → `[]`, insert → `null`, remove/update → no-op when Supabase is unconfigured), the catalog merge on load, and error handling (log via `console.error`, then rethrow so hooks can roll back optimistic state). Each game's `{entity}Service.ts` is a thin config adapter over this factory that re-exports the produced functions under the game's public names (`loadCharactersFromDB`, `insertArcanist`, `deleteOperator`, …).

### Extras Adapter

The optional `extras: { selectFragment, mapRow }` seam on the roster-persistence config, for game-specific joined-table reconstruction at load time. `selectFragment` is appended to the base select; `mapRow(row, tracked)` runs after `fromRow` to attach structures built from joined tables. Used by HSR (equipped relics with substats, ordered build-preference chains) and N2E (ordered cartridge-preference chains and comments). Games without extras (R1999, AE) omit the adapter and incur no extra query cost.

### Preference Rows

Variable-length, ordered stat-preference chains (HSR build preferences, N2E cartridge preferences, P5X revelation preferences) persisted as child rows with sequential `order_index` and a shared column vocabulary (`stat` / `operator_to_next` / `order_index`). Saved exclusively through the shared `savePreferenceRows` helper in `src/services/rosterPersistence.ts`, which sends the delete-existing-rows / parent-update / reinsert steps as one call to the `replace_preference_rows` plpgsql function (`SECURITY INVOKER`, so the caller's RLS still applies) — one round trip, and the steps commit or roll back together. The helper is deliberately the _only_ client-side implementation of the pattern and the function its only server-side one. The chain↔rows codec lives behind the same seam: `chainToRows(chain, { dbId, fkColumn, extra })` builds insert rows (re-deriving `order_index` from array position — never the entries' stored `orderIndex`, which the shared chain editor lets go stale) and `rowsToChain(raw)` reconstructs an ordered chain; they are the only implementation of chain serialization/reconstruction. Non-chain scalars (parent-column updates like comments and set ids, P5X's single-row set categories) stay per-game glue outside the codec. Game-specific write functions (`saveBuildPrefs`, `saveCartridgePreferences`, `saveRevelationPreferences`) remain per-game exports composing the codec + helper.

### Equipment Slot

An equipped item occupying one named slot on a tracked entity (HSR relic in `hsr_equipped_relics`, ZZZ Drive Disc in `zzz_equipped_discs`), unique per `(tracked row, slot)` and carrying a variable-length list of substat child rows. Saved exclusively through the shared `upsertEquipmentSlot` helper in `src/services/rosterPersistence.ts`, which sends the slot upsert / substat delete / substat reinsert as one call to the `upsert_equipment_slot` plpgsql function (`SECURITY INVOKER`) — one round trip, atomic, and the only implementation of the pattern on either side. The per-game `upsertRelic` / `upsertDisc` exports are config adapters over it (table, row, conflict key, substat table and FK). P5X revelation cards store substats as an array column on the slot row and need no child rows, so they upsert directly.

### Partner (CZN)

Chaos Zero Nightmare's weapon analog: a gacha support unit assigned to exactly one Combatant whose passive is active only while the Partner's class equals the Combatant's. Tracked the way R1999 tracks a Psychube — as columns on the combatant row, never as its own tracked entity: `partnerId` (`ALL_CZN_PARTNERS` id, the kebab slug of the Partner's name, or `null`), `partnerLevel` (1–60), `partnerEgo` (Partner Manifest Ego, 0–4, shown T0–T4), plus `partnerPreferences`, an ordered id list in the AE weapon-preferences shape whose equipped-vs-preferred rank the card reports with the shared match badge. The Partner picker and the preference options offer only same-class Partners (an equipped off-class Partner stays listed so a stored value is never invisible). The Partner catalog is generated beside the combatant catalog by the Update Pipeline from the CZN Meta Decks partners catalog (icons are face crops of its portraits; unreleased Partners withheld by `scripts/seeds/czn-partner-holds.json`), with `scripts/seeds/czn-partners.json` as its overlay seed and `scripts/seeds/czn-id-pins.json` keeping committed ids stable across in-game respellings.

### Motive (SP)

Silver Palace's weapon analog and the twin of the CZN Partner: one Motive per Character, whose passive is active only while the Motive's Identity equals the Character's. Tracked as columns on the character row, never as its own tracked entity: `motiveId` (`ALL_SP_MOTIVES` id, a hand-assigned kebab slug, or `null`), `motiveLevel` (1–80), `motiveRank` (refinement, 1–5, shown R1–R5), plus `motivePreferences`, an ordered id list whose equipped-vs-preferred rank the card reports with the shared match badge. The Motive picker and the preference options offer only same-Identity Motives (an equipped off-Identity Motive stays listed so a stored value is never invisible). A Motive is identified by its id alone; ids are never derived from names. The Motive catalog is generated beside the character catalog from the curated seed `scripts/seeds/sp-motives.json`.

### Psyche (SP)

Silver Palace's Character duplicate system: rank 0–6, one rung per extra copy. Field `psyche` (`SpTrackedCharacter`), DB column `psyche` with `CHECK 0..6`, displayed `P{n}` (`P0`–`P6`).

### Identity / Reactor Attribute (SP)

The two taxonomy axes of a Silver Palace Character, stored as open strings exactly as the curated seeds spell them (`identity`, `attribute`) and coloured through badge lookup maps that fall back to a neutral badge showing the raw string. **Identity** (Hero, Guardian, Outlaw, Victim, Saviour, Witness at launch) is also a Motive field and the equip join key (see Motive). **Reactor Attribute** (Ignis, Glacies, Fulmen, Gravitas, Radiatio, Alba, Ferrugo at launch) is the element axis.

### Avatar Variant (SP)

A catalog-supplied alternative portrait for one roster entry, chosen per user: the Detective is a single Character whose catalog entry carries a male and a female form in `variants` (`{ id, label, imageUrl }`; `null` on every other Character). The choice is the tracked field `avatarVariant` (DB column `avatar_variant`, nullable text). The first variant is the default: a Character with variants and no stored choice, or a stored id the catalog no longer lists, shows its first variant; a Character without variants shows its own `imageUrl`. The card and the party slots resolve the portrait through the one `resolveCharacterImage` helper. Variants are declared on the character's entry in the curated seed `scripts/seeds/sp-characters.json`.

### Memory Fragment (CZN)

Chaos Zero Nightmare's relic analog: six Equipped Slots per Combatant, typed I Shock, II Suppression, III Denial (fixed mains Flat ATK / Flat DEF / Flat HP), IV Ideal, V Desire, VI Imagination (variable mains from per-slot pools). Tracked in the ZZZ Drive Disc shape: `czn_equipped_fragments` (one row per combatant + slot: `set_id`, `main_stat`) with `czn_fragment_substats` child rows (stat names only — no values, rarity, or level), saved through `upsertEquipmentSlot`; a **Set** is a catalog entry (`CznFragmentSet { id, name, pieces: 2 | 4 }`) that is either a 2-piece or a 4-piece set, never both. The Target Build (`CznFragmentBuildPreferences`) holds an ordered **target-set composition** (`targetSetIds` — Set ids whose pieces sum to at most 6, e.g. 4+2 or 2+2+2; order is display only) as `target_set` Preference Rows in `czn_fragment_preferences` beside the main-stat chains for slots IV–VI and the substat chain, plus comments as a parent column. `calculateFragmentScore` is a config adapter over the shared equipment-scoring core, and `calculateCznBuildScore` blends it with the Partner preference-rank term (0.25 / 0.75, active-side renormalised) for the card badge and the score sort. Slot names and stat pools are hand-maintained in `src/data/chaos-zero-nightmare/fragments.ts`; the Set catalog is generated by the Update Pipeline from the Prydwen page's webpack chunk, with `scripts/seeds/czn-fragment-sets.json` as its overlay seed.

### Stat Fidelity

Covers both the **label** and the **order** of a game's stats; both are single-sourced in that
game's `data/{game}/*.ts` catalog arrays.

**Order.** Stat pools (`MAIN_STATS` per slot, `SUB_STATS`) are arranged in one game-agnostic
**semantic order** — Offensive → Defensive → Tempo → Supporting, flat before its percent within a
bucket. The order is explicit in the catalog array; the shared input primitives render options in
array order with no runtime sort. Auto-generated pools (N2E) are emitted in this order by their
update script via an explicit ordered label list; an unlisted stat sorts to the end (surfacing it)
rather than being classified. The full taxonomy lives in the `shared-ui-components` spec
("Semantic stat-option ordering").

**Label.** A stat's displayed label is the **verbatim in-game string for that game** — mirroring the game's own abbreviation and spacing conventions, never our own shorthand or an external guide's (HSR: `CRIT DMG`, `HP%`; N2E: `CRIT DMG %`; P5X: `Crit Mult.`, `Ailment Acc.`, `Attack%` — noun full, trailing modifier abbreviated, `%` no-space only on the plain stat percent variants). Labels are single-sourced in that game's `data/{game}/*.ts` catalog. Where a label may be re-pinned to track in-game text, the **stored value is a stable id decoupled from the label** (P5X `STAT_LABELS` id→label map; `toStatOptions` feeds `{ value, label }` to the shared `Select` / `SubStatList` / `PreferenceChain` primitives), so re-labelling never invalidates a saved row; an id with no label resolves to the raw id, never blank. New games inherit this rule.

### Console (N2E)

The Neverness to Everness housing that comprises a character's equipped **cartridge** (with its
rarity/level/main/sub stats) and their **modules**. Modules are a distinct N2E progression system
tracked minimally — a single `modulesConfigured` boolean done/not-done flag on the tracked character
(the shape of HSR's `tracesAttained`), not a modeled item. The **Target Build** (the read-only
cartridge-preference readout: Set, Main chain, Subs chain, comments) is the Console's shared
preference display, relevant to both cartridge and modules. In the character card the Console renders
as a single labeled group in the edit body (after Arc), ordered cartridge → modules → Target Build.
Its full behaviour lives in the `n2e-character-detail` spec.

### Mindscape (ZZZ, P5X)

Two unrelated in-game systems that share the word; both names are verbatim in-game and neither is
renamed. Always qualify by game in specs and review.

**ZZZ — Mindscape Cinema.** The Agent duplicate system: rank 0–6, one rung per extra copy. Field
`mindscape` (`ZzzTrackedAgent`), DB column `mindscape` with `CHECK 0..6`, displayed `M{n}`
(`M0`–`M6`). This is ZZZ's dupe axis. Its full behaviour lives in the `zzz-agent-detail` spec.

**P5X — Mindscape.** The Thief passive node tree, split into an Outer half and an Inner half that
gates behind it. Tracked as ordered completion, not a rank: field `mindscapeProgress`
(`P5xTrackedThief`), `0` not started / `1` Outer maxed (Inner pending) / `2` Inner's common-material
nodes done and waiting on the rare **Venus Gem** (Venus-gated) / `3` whole tree; DB column
`mindscape_progress` with `CHECK 0..3`. Summary chip `MS O` / `Gated` / `MS ✓`, absent at `0` — the
Venus gate mirrors the Skills Rose gate (skills wait on **Everlasting Incense**, drawn as a golden
rose). Both gate chips and their filter chips lead with the item's in-game icon
(a **Gate Item** — see below); on the card both read "Gated", so the icon's alt text names the
item. P5X's dupe axis is a _separate_ field, `awareness` (A0–A6). Its full behaviour lives
in the `p5x-thief-detail` spec.

**P5X — Mindscape Core.** A later per-Thief extension of the P5X Mindscape that raises the level
cap and adds passives, released to Thieves in waves. Eligibility is the catalog field
`hasMindscapeCore` (`P5xThief`), generated from Lufelnet's global character table (`has_innate`);
see the `p5x-mindscape-core-catalog` spec. Progress is the tracked field `mindscapeCoreProgress`
(`P5xTrackedThief`), ordered 0–5: none / Activated / Advancement 1 / Advancement 2 /
Amplification 1 / Amplification 2. Advancement 1 and 2 raise the Thief's level cap from 80 to 90
and 100; the cap is derived (`p5xLevelCap`), never stored, and never clamps the level — a level
above it is flagged. Its full behaviour lives in the `p5x-thief-detail` spec.

### Gate Item

The rare in-game item a tracked progression stalls on, behind a **gated** derived state: P5X
skills wait on Everlasting Incense (Rose-gated) and Inner Mindscape on the Venus Gem
(Venus-gated); ZZZ skills wait on Hamster Cage Passes (Pass-gated). The item's in-game icon leads
every surface that shows the gate — filter chip and pill, card summary chip, edit option. Each game
declares its gate items in two tables (`scripts/lib/{game}-items.mjs`,
`src/pages/{game}/gateItems.ts`) over shared code (`scripts/lib/item-icons.mjs`,
`src/lib/gateItems.ts`); the `gate-item-icons` spec holds the rules.

### Party / Lineup

A saved team of tracked entities: a row in `{game_prefix}_parties` plus member rows in `{game_prefix}_party_members`, each member carrying a `slot_index` (0–3, maximum 4 members, enforced by CHECK constraint and `UNIQUE(party_id, slot_index)`). "Lineups" is the UI name for the parties view on each game page. All games' parties carry an optional `tier` and an `is_favorited` flag. After a save, the DB is the source of truth: the party hook reloads all parties.

App-side, all games share the single `Party` / `PartyMember` types in `src/types.ts`: a member is `{ entityId, slotIndex }` regardless of game — the per-game DB column name (`character_id`, `arcanist_id`, `operator_id`, `thief_id`) is mapped at the party-persistence seam by `memberFromRow` / `memberToRow`, and `tier` / `isFavorited` are optional fields present only for the games whose tables carry them.

A party can also carry a **Companion Slot** pick: one entity chosen from a separate catalog (not the game's roster), persisted as a single nullable party-level column — never a member row — and surfaced app-side as the optional `Party.companionId`. The seam is `PartyViewConfig.companionSlot` (label, companion catalog, image resolvers) on the view side and the persistence extras on the DB side; ZZZ's Bangboo (`bangboo_id` on `zzz_parties`) is the only current user. Games without the config are untouched — their save payloads never carry `companionId`.

### Party Persistence Factory

The config-driven factory `createPartyPersistence(config)` in `src/services/rosterPersistence.ts` — the single shared implementation of party CRUD. Config supplies: parties table, members table, default party name, member row mappers (`memberFromRow` / `memberToRow`), and optional extras (`extraSelect` / `extraFromRow` / `extraToRow`) for game-specific party columns such as `tier` and `is_favorited`. It produces `loadParties`, `saveParty`, `deleteParty`, and `toggleFavoriteParty`; each game's `partyService.ts` is a thin config adapter re-exporting them. `saveParty` sends the party insert/update, member delete, and member reinsert as one call to the `save_party` plpgsql function (`SECURITY INVOKER`) — one round trip, atomic; its `PartySaveResult` therefore carries only `partyId`, null on failure.

Party error semantics are deliberately **asymmetric**:

- `loadParties` logs and **throws** — the shared party hook catches.
- `saveParty` never rejects: it resolves a **`PartySaveResult`** `{ partyId }` — `partyId: null` when the atomic `save_party` RPC fails (party row and members roll back together, so there is no partial-save state to report). Nothing in the save call chain catches, so a thrown save error would surface as an unhandled promise rejection.
- `deleteParty` and `toggleFavoriteParty` log and **return `false`**.

These return values are signals for the shared party hook (`useParties`), which owns mutation feedback: every failed outcome reaches the user as a toast (save failed, reload after save failed, delete failed, favorite reverted), and the Party View keeps the editor open when a save resolves without an id. The hook also mirrors the roster hook's load state — `isInitialLoad`, `isLoadError`, `retryLoad` — so the parties tab renders the shared `ErrorState` on a failed load instead of a false empty state.

With the DB disabled: `loadParties` → `[]`, `saveParty` → `{ partyId: null }`, `deleteParty` / `toggleFavoriteParty` → `false`, without touching Supabase.

### Party View

The config-driven shared UI module `PartiesView` in `src/components/parties/` — the single implementation of the Lineups view (header, sorted card grid, empty and signed-out states, party card, create/edit editor modal with slot picker). Its per-game adapter is a `PartyViewConfig`: display nouns and placeholders, slot/list image resolvers, an optional slot accent class, an optional `searchKeys` list naming the entity fields the member picker fuzzy-searches (Fuse, threshold 0.3; defaults to `name` only — set it to the game's roster `fuseKeys` for roster/picker search parity), `supportsTier` / `supportsFavorite` flags gating the tier selector, tier banner, favorite star, and the favorites-then-tier sort, an optional `companionSlot` (the party-level Companion Slot pick — see Party / Lineup), and an optional variant class for game visual overrides (currently unused — all games render the canonical party card). The UI-side twin of the Party Persistence Factory: each game's `PartiesTab.tsx` is a thin config adapter over it, exactly as each game's `partyService.ts` is over the factory. View behaviour is tested once against `PartiesView`; per-game tests cover only config wiring. Collection-modality trackers (Digimon) have no parties; their `secondView` slot carries a Completion view instead.

### Build Priority

The derived, read-only todo list behind each roster-modality page's **Priority** view (the layout's optional third view): the tracked entities that are a member of at least one party and still have an open gap, highest Priority Tier first. Computed on every render by `buildPriority` in `src/utils/buildPriority.ts` from the parties and roster the page already loads — nothing is stored, and no service, hook, or table knows about it. Rendered by the shared `PriorityView` (`src/components/priority/`); a game contributes only its Gap Rules, a face-image resolver, and its nouns. Inside a tier, rows are ordered by open-gap count ascending, favorites first, then name; an entity with no open gap is not listed. Activating a row opens the entity in the roster through the view hook's `openEntity`: the roster view with the search set to its name, where its card is shown collapsed and then expands into edit mode on its own (`GameCardShell` `autoEdit`). Collection-modality trackers have no Build Priority.

### Priority Tier

An entity's place in the Build Priority: the best tier of any party that holds it as a member, ordered `S+`, `S`, `A`, `B`, then untiered (a party saved with no tier). Derived from `Party.tier`, never assigned to the entity. An entity in no party has no Priority Tier and is not listed; a party-level Companion Slot pick is not a member.

### Gap Rule

One investment a game counts as unfinished work, declared as data in `src/pages/{game}/priorityGaps.ts` (`GapRule`: `id`, `isOpen(entity)`, `label(entity)` showing the current value, optional gate-item `icon`). An entity's **open gaps** are the rules that evaluate open, in declaration order. Rules read the caps the card already defines rather than restating them. A rank raised by duplicate copies — of the entity or of its equipment — never gets a rule; a rung behind a Gate Item does, and carries that item's icon. An empty equipment slot is one gap ("equipped"), not also a level gap. The equipment-score rule is open while the grade is below S and closed when no score can be computed.

### Product

The Digimon tracker's Tracked Entity: one `DgmProduct` in `src/data/digimon/products.ts` (generated from `scripts/seeds/dgm-products.json`) per release — Digivice -25th COLOR EVOLUTION-, Digital Monster Ver.20th — with `id`, `name`, `line`, `series`, `releaseYear` (the earliest variant year), its **Variants**, and an optional **Progress Guide**. A tracked product (`DgmTrackedProduct`) adds `isFavorited`, `notes`, `progress` (checked guide item ids), and `variantState`. The roster machinery is unchanged: `productService` is a Roster Persistence adapter with an Extras Adapter for the variant rows, `useProducts` a `useRoster` hook, `ProductCard` a Game Card Shell filler, `AddProductModal` an `AddEntityModal` wrapper. Adding a product records interest only; variants are set afterwards in the product editor.

### Variant

One colourway or regional edition of a Product (`DgmVariant`: `id`, `colorway`, `releaseYear`, `region`, `imageUrl`). Variant ids are the former device ids, so ImageKit assets under `/assets/digimon/devices/{id}.webp` never move. Per-user variant state lives in `dgm_tracked_variants` — one row per (tracked product, variant) holding a `wishlist` flag and one **Copy** counter per **Condition** (`sealed`, `boxed`, `loose`) — and exists only while it is wishlisted or holds at least one copy (`CHECK (wishlist OR sealed + boxed + loose > 0)`); a write that would leave it empty deletes the row instead. Wishlist is independent of ownership: a variant can be owned and still wanted. Variant writes are single-row upserts / deletes (`upsertVariant`, `deleteVariant`), driven from the hook (`setVariantCopies`, `setVariantWishlist`) through `queueAction` like an Equipment Slot.

### Copy / Condition

One physical unit of a Variant the collector holds. Copies have no identity — no acquired date, price, or serial — only a count per **Condition**: **sealed** (factory shrink-wrap intact, never opened), **boxed** (opened, box and inserts kept), **loose** (device only). The ladder runs sealed > boxed > loose in completeness; a sealed copy is the only one that cannot be played. The product editor edits counts with one `Stepper` per condition; the card and the Completion view show the copy total (`copyCount`).

### Playable

A Variant is playable when it holds at least one opened copy — `boxed + loose > 0` (`variantPlayable`); a Product is playable when any of its variants is (`isPlayable`). Playable, not Ownership, is the Game Progress gate: a collector whose only copy is sealed owns the product but cannot run its game.

### Ownership

A Product's ownership is derived from its variant state, never stored (`deriveOwnership` in `src/pages/digimon/ownership.ts`): **owned** when any variant holds a Copy (`variantOwned`), else **wishlist** when any variant is wishlisted, else **interested** (tracked, nothing set). A wishlist flag on an owned variant never lowers ownership, and the card shows no wishlist marker for it — wishlist is editor-only once a copy is held. The card's ownership chip and dot line, and the Completion view's counts (only owned counts) read this one module; the Game Progress gate reads its sibling `isPlayable` (see Playable). The card's picture is the first owned variant, else the first catalog variant.

### Progress Guide / Progress Track

A Product's in-game checklist (`DgmProgressGuide`, from `scripts/seeds/dgm-guides/<productId>.json`, hand-written once per product from the device and its manual — Humulos's guides inform the transcription and are never fetched): an `overall` formula (`track-mean`: mean of track percentages; `item-weighted`: done over every item) and ordered **Progress Tracks** — Partners, Friends, Map — each made of groups of checkable **Progress Items** (`id` = `{trackId}:{slug}`, `label`, optional `hint`, optional `requires`). Items are booleans; there are no numeric progress values. `requires` drives the toggle semantics in `src/pages/digimon/gameProgress.ts`: checking an item pulls in its prerequisites transitively, unchecking drops its dependents transitively.

### Game Progress

The checked Progress Item ids of a tracked Product — the `progress` text array on `dgm_tracked_products`, rewritten whole on every toggle through the debounced queue (`updateProgress`, a Field Updater). Surfaced on the product card only when the product has a guide and is **Playable** (some copy is boxed or loose): an overall-percentage header badge and one bar per track; the product editor's track tabs are disabled otherwise, and while the product is owned but every copy is sealed the Variants tab says "Open a copy to track progress." Stored progress is kept, not cleared, when the product stops being playable.

### Update Pipeline

The build-time write side of the asset/data pipeline. Each game has a `scripts/update-{game}-data.mjs` that fetches the latest data from external sources, idempotently downloads and uploads images to ImageKit (skipping already-uploaded assets unless `--reupload-*` flags are passed), and regenerates that game's Catalog files — the script is the only producer of those files. Shared plumbing (env loading, ImageKit init/exists/upload, the per-asset skip-or-upload skeleton `ensureAsset`, reupload-flag parsing, fetch/download, slug/escape helpers, catalog diffing, generated-file banner) lives once in `scripts/lib/pipeline.mjs`; scripts compose it, never copy it, while game-specific fetching, mapping, and codegen bodies stay in each script. Every per-asset loop calls `ensureAsset` — skip when the asset is already on ImageKit (unless reupload was requested), otherwise fetch via the script's source-specific closure and upload — and drives its counters and missing-asset lists off the returned `'skipped' | 'uploaded' | 'failed'`. A matching `.github/workflows/update-{game}-data.yml` runs weekly (plus manual dispatch) and auto-creates a PR when the run produced changes. Exception: the AE weapon catalog (`weapons.ts`) is still hand-authored — the AE pipeline covers operators only until a structured weapon source exists. Seed-driven variant: when the Catalog is curated rather than fetched (Digimon devices — which colourways count as entries is the collector's call), the script reads a hand-authored seed (`scripts/seeds/dgm-devices.json`) as its source, validates it, and generates the Catalog from it — the seed is edited by hand, the Catalog never; such workflows are manual-dispatch only, since there is no upstream to poll. Silver Palace is seed-driven with no workflow at all: both of its Catalogs come from hand-entered seeds (`scripts/seeds/sp-characters.json`, `scripts/seeds/sp-motives.json`), because no site that carries its launch data may be read by a script, so an update is a seed edit plus one local run of `scripts/update-sp-data.mjs`. That script also guards removals: a committed id missing from the seed aborts the run unless `--allow-removals` is passed, and a committed Catalog file it cannot fully read back aborts it too. External sources inform a seed but never overwrite it: a sync step may diff a source (Wikimon for `dgm`) against the seed and report drift for a human to fold in. Overlay-seed variant: when a fetched source lags the game, the script merges a hand-curated **overlay seed** (`scripts/seeds/p5x-thieves.json`, `scripts/seeds/p5x-personas.json`) of the entries the source lacks after the fetched list (`validateOverlaySeed` then `applyOverlay` in `pipeline.mjs`); each overlay entry's `id` is the slug the source will eventually assign, upstream wins on collision, and the run warns so the shadowed seed entry is deleted by hand.

## Cross-References

- Operational conventions, directory layout, wiring checklist, testing patterns, guard rails: `CLAUDE.md`.
- Known Limitations (RPC atomicity verification): `CLAUDE.md` → Known Limitations.
- Capability specs elaborating these concepts: `openspec/specs/shared-roster-persistence/`, `openspec/specs/shared-parties/`, `openspec/specs/shared-data-pipeline/`, `openspec/specs/shared-roster/`.
