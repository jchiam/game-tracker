# Proposal

## Why

**Silver Palace** (Elementa) launched worldwide on 2026-12-14. It is a character-collecting action RPG whose persistent per-character progression (level, Psyche duplicates), one-weapon-per-character slot (Motives) and four-character teams map directly onto machinery the tracker already has. Chaos Zero Nightmare is the structural twin: its Phase 1 (roster and parties) and Phase 2 (Partner, the weapon analog) together are the template. This change ships both in one step because the user tracks Motives from day one. Gear (Implements, Epiphanies, Catalysts) follows as a later change.

## What Changes

- Add **Silver Palace** as the 9th game module (`id: 'sp'`, path `/silver-palace`, DB prefix `sp_`, entity noun **Character**, modality `roster`), following the per-game module pattern.
- New generator script `scripts/update-sp-data.mjs` composing `scripts/lib/pipeline.mjs`. Both catalogs are **curated seeds** (`scripts/seeds/sp-characters.json`, `scripts/seeds/sp-motives.json`), the Digimon model: no site with launch data may be read by a script (Prydwen answers scripts with a bot challenge; the one fetchable fan wiki still carries closed-beta names). The script validates the seeds, seeds images to ImageKit and emits both catalogs. There is no weekly workflow in this change.
- New generated catalog `src/data/silver-palace/characters.ts`: `SpCharacter { id, name, rarity, attribute, identity, combatStyle, imageUrl, variants }`. `id` is a hand-assigned kebab-case slug, frozen once shipped. Rarity `4 | 5`. `attribute` (Reactor Attribute), `identity` and `combatStyle` are open strings with data-driven badge maps.
- New generated catalog `src/data/silver-palace/motives.ts`: `SpMotive { id, name, rarity, identity, imageUrl }`, rarity `3 | 4 | 5`.
- New tracked entity `SpTrackedCharacter` with `level` (1–80), `psyche` (0–6, shown `P0`–`P6`), `isFavorited`, `avatarVariant`, and the equipped Motive: `motiveId`, `motiveLevel` (1–80), `motiveRank` (refinement 1–5, shown `R1`–`R5`), `motivePreferences` (ordered id list).
- **Avatar variant**: the Detective is one roster entry whose catalog entry carries two `variants` (the male and the female form). The card offers a toggle; the choice is stored per user as `avatarVariant` and drives the portrait on the card and in party slots.
- Character card composed from `GameCardShell`: rarity, attribute and identity badges, level slider, Psyche rung, Motive summary line with the shared match badge, Motive and Preferred Motives edit sections.
- Full **Parties** stack for four-character teams through the shared `PartiesView` config adapter with the default four slots; tier and favorite supported.
- App wiring: `types.ts`, a `GAMES` registry entry, `bg-sp-sel` in `index.css`, `color.sp` design tokens, selection cover and switcher icon assets.
- Supabase migration in `jonzone-supabase`: three tables with RLS, and the `assert_game_table` allowlist extended with `sp`.
- Docs: game lists in `CLAUDE.md`, `AGENTS.md`, `CONTEXT.md`, `README.md`; a `sp` Catalog Data Sources block; the stale "Wiring a New Game" steps corrected.
- **Deferred** (out of scope): Method (skill) levels, Implements, Epiphanies, Catalysts, Friendship, faction, roster filter chips, a Motive roster view, Motive passive text.

## Capabilities

### New Capabilities

- `sp-data-pipeline`: the generator script: seed validation, the removal guard, character and Motive codegen, ImageKit seeding with reupload flags, catalog diff reporting.
- `sp-character-catalog`: generated static catalog of Characters (`ALL_SP_CHARACTERS`) with verbatim taxonomy and avatar variants, and the curated seed it is generated from.
- `sp-character-detail`: per-character tracked fields (level, Psyche, favorite, avatar variant), sort and search, and the card's composition over the shared Game Card Shell.
- `sp-motive-catalog`: generated static catalog of Motives (`ALL_SP_MOTIVES`) and the curated seed it is generated from.
- `sp-motive-tracking`: the per-character equipped Motive (id, level, rank), the Identity-scoped picker, the ordered preferred-Motives list, the match badge, and the card's Motive summary line and edit sections.

### Modified Capabilities

- `shared-card-base`: Silver Palace joins the game cards that use the shared `.pref-match-badge` pill.
- `shared-parties`: Silver Palace joins the games enumerated under party slot constraints (default four slots, indices 0–3), the favorite toggle and the tier field.

## Impact

- **New code**: `src/data/silver-palace/{characters,motives}.ts` (generated), `scripts/seeds/sp-{characters,motives}.json`, `scripts/update-sp-data.mjs`, `scripts/lib/sp-seeds.mjs`, `scripts/lib/sp-codegen.mjs`, `scripts/lib/sp-art.mjs` (each + test), `src/services/silver-palace/`, `src/hooks/silver-palace/`, `src/pages/silver-palace/`.
- **Modified code**: `src/types.ts`, `src/lib/imagekit.ts` (+ test; `getSpCharacterAvatarUrl`, a top-anchored square avatar for the tall portraits), `src/lib/games.ts` (+ test), `src/index.css`, `src/styles/design-tokens.json` (+ generated `tokens.css`, token story), `tests/selection-page.spec.ts`, `CLAUDE.md`, `AGENTS.md`, `CONTEXT.md`, `README.md`.
- **Database** (`jonzone-supabase`): `sp_tracked_characters`, `sp_parties`, `sp_party_members` with RLS, policies and indexes; `assert_game_table` replaced with `sp` added.
- **Infra**: ImageKit gains a `silver_palace` folder. No CSP change (the image host is touched only by the Node script). No new secret.
- **No breaking changes** to existing games.
