import type { SpMotivePatch, SpTrackedCharacter } from '@/types';
import { ALL_SP_MOTIVES } from '@/data/silver-palace/motives';
import { GameBadge } from '@/components/GameBadge';
import { GameCardShell } from '@/components/GameCardShell';
import { LevelSlider } from '@/components/LevelSlider';
import { PreferenceChain } from '@/components/PreferenceChain';
import { ProgressSection } from '@/components/ProgressSection';
import { SegmentedButtons } from '@/components/SegmentedButtons';
import { Select } from '@/components/Select';
import { StatChip } from '@/components/StatChip';
import { getProgressStyle } from '@/utils/progressGradient';
import {
  SP_MAX_LEVEL,
  SP_MAX_PSYCHE,
  SP_MOTIVE_MAX_LEVEL,
  SP_MOTIVE_MAX_RANK,
  SP_MOTIVE_MIN_RANK,
} from '@/hooks/silver-palace/characterLimits';
import {
  formatMotiveRank,
  formatPsyche,
  getAttributeBadge,
  getIdentityBadge,
  getRarityBadge,
} from '@/pages/silver-palace/components/characterBadges';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';
import { resolveMotiveRank } from '@/pages/silver-palace/components/motiveMatch';
import { sortMotivesForDisplay } from '@/pages/silver-palace/components/motiveSort';
import '@/pages/silver-palace/components/CharacterCard.css';

// Psyche is a single rung 0–6: P0 is the base state, P1–P6 the duplicate unlocks.
const PSYCHE_OPTIONS = Array.from({ length: SP_MAX_PSYCHE + 1 }, (_, p) => ({
  value: String(p),
  label: formatPsyche(p),
}));

// Motive rank is 1-based: one copy owned is R1.
const MOTIVE_RANK_OPTIONS = Array.from(
  { length: SP_MOTIVE_MAX_RANK - SP_MOTIVE_MIN_RANK + 1 },
  (_, i) => ({
    value: String(SP_MOTIVE_MIN_RANK + i),
    label: formatMotiveRank(SP_MOTIVE_MIN_RANK + i),
  }),
);

interface CharacterCardProps {
  character: SpTrackedCharacter;
  onRemove: (id: string, e: React.MouseEvent) => void;
  onUpdateLevel: (id: string, level: number) => void;
  onUpdatePsyche: (id: string, psyche: number) => void;
  onUpdateAvatarVariant: (id: string, variantId: string | null) => void;
  onUpdateMotive: (id: string, patch: SpMotivePatch) => void;
  onUpdateMotivePreferences: (id: string, preferences: string[]) => void;
  onToggleFavorite: (id: string, value: boolean) => void;
  /** Projection-stability release point — fired on the ✓ edit collapse. */
  onEditCommit?: () => void;
  /** Expand into edit mode on its own — see GameCardShell `autoEdit`. */
  autoEdit?: boolean;
}

export function CharacterCard({
  character,
  onRemove,
  onUpdateLevel,
  onUpdatePsyche,
  onUpdateAvatarVariant,
  onUpdateMotive,
  onUpdateMotivePreferences,
  onToggleFavorite,
  onEditCommit,
  autoEdit,
}: CharacterCardProps) {
  const rarity = getRarityBadge(character.rarity);
  const attribute = getAttributeBadge(character.attribute);
  const identity = getIdentityBadge(character.identity);

  // A character without variants has no Avatar control. With variants the
  // control always shows a selection: a null or stale stored id reads as the
  // first variant, the same default the portrait resolver applies.
  const variants = character.variants && character.variants.length > 0 ? character.variants : null;
  const avatarOptions = variants?.map((v) => ({ value: v.id, label: v.label })) ?? [];
  const selectedVariant =
    variants?.find((v) => v.id === character.avatarVariant) ?? variants?.[0] ?? null;

  // A Motive's passive only activates when its Identity matches the
  // character's, so the picker and the preference options are scoped to
  // same-Identity Motives. An equipped Motive outside that set is appended so
  // the stored selection stays visible and changeable. Two Motives can share a
  // name, so everything here is keyed by id.
  const equipped = ALL_SP_MOTIVES.find((m) => m.id === character.motiveId) ?? null;
  const sameIdentity = sortMotivesForDisplay(
    ALL_SP_MOTIVES.filter((m) => m.identity === character.identity),
  );
  const equippableMotives =
    equipped && !sameIdentity.includes(equipped) ? [...sameIdentity, equipped] : sameIdentity;
  const motiveOptions = equippableMotives.map((m) => ({
    value: m.id,
    label: `${m.name} (${m.rarity}★)`,
  }));

  // Match badge: where the equipped Motive ranks in the preference list.
  const prefCount = character.motivePreferences.length;
  const matchRank = resolveMotiveRank(character.motiveId, character.motivePreferences);
  const showMatchBadge = prefCount > 0 && character.motiveId !== null;
  // First choice reads full/teal; lower ranks step toward rust; not-listed = off-build rust.
  const matchPs =
    matchRank === null
      ? getProgressStyle(0, 0, 1)
      : getProgressStyle(prefCount - matchRank, 0, prefCount);
  const matchLabel = matchRank === null ? 'Off-build' : `#${matchRank + 1}`;

  // Investment chips share the cross-game rust→teal gradient.
  const levelPs = getProgressStyle(character.level, 1, SP_MAX_LEVEL);
  const psychePs = getProgressStyle(character.psyche, 0, SP_MAX_PSYCHE);
  // Motive line: name teal when equipped / rust when empty; level and rank by their own rungs.
  const motiveNamePs = getProgressStyle(character.motiveId ? 1 : 0, 0, 1);
  const motiveLevelPs = getProgressStyle(character.motiveLevel, 1, SP_MOTIVE_MAX_LEVEL);
  const motiveRankPs = getProgressStyle(
    character.motiveRank,
    SP_MOTIVE_MIN_RANK,
    SP_MOTIVE_MAX_RANK,
  );

  return (
    <GameCardShell
      name={character.name}
      imageUrl={resolveCharacterImage(character, character.avatarVariant)}
      entityNoun="Character"
      isFavorited={character.isFavorited}
      onToggleFavorite={(value) => onToggleFavorite(character.id, value)}
      onEditCommit={onEditCommit}
      autoEdit={autoEdit}
      onRemove={(e) => onRemove(character.id, e)}
      badges={
        <>
          <GameBadge label={rarity.label} variant="sp-rarity" modifier={rarity.modifier} />
          <GameBadge label={attribute.label} variant="sp-attribute" modifier={attribute.modifier} />
          <GameBadge label={identity.label} variant="sp-identity" modifier={identity.modifier} />
        </>
      }
      summaryStats={
        <>
          <StatChip
            label={`Lv ${character.level}`}
            style={{ color: levelPs.color, borderColor: levelPs.borderColor }}
          />
          <StatChip
            label={formatPsyche(character.psyche)}
            style={{ color: psychePs.color, borderColor: psychePs.borderColor }}
          />
        </>
      }
      summaryLine={
        <>
          {character.motiveId ? (
            <>
              <span style={{ color: motiveNamePs.color }}>
                {equipped?.name ?? character.motiveId}
              </span>
              <span style={{ color: motiveLevelPs.color }}>
                &nbsp;·&nbsp;Lv&nbsp;{character.motiveLevel}
              </span>
              <span style={{ color: motiveRankPs.color }}>
                &nbsp;·&nbsp;{formatMotiveRank(character.motiveRank)}
              </span>
            </>
          ) : (
            <span className="no-motive" style={{ color: motiveNamePs.color }}>
              &mdash;
            </span>
          )}
          {showMatchBadge && (
            <span
              className="pref-match-badge"
              style={{ color: matchPs.color, borderColor: matchPs.borderColor }}
              title="Equipped Motive vs preferred"
            >
              {matchLabel}
            </span>
          )}
        </>
      }
      editBody={
        <>
          <ProgressSection label="Level" value={`${character.level} / ${SP_MAX_LEVEL}`}>
            <LevelSlider
              name={`level-${character.id}`}
              value={character.level}
              min={1}
              max={SP_MAX_LEVEL}
              onChange={(n) => onUpdateLevel(character.id, n)}
            />
          </ProgressSection>

          <ProgressSection label="Psyche" value={formatPsyche(character.psyche)}>
            <SegmentedButtons
              className="psyche-row"
              options={PSYCHE_OPTIONS}
              value={String(character.psyche)}
              coloring="investment"
              onChange={(v) => onUpdatePsyche(character.id, Number(v))}
            />
          </ProgressSection>

          {variants && (
            <ProgressSection label="Avatar">
              <SegmentedButtons
                className="avatar-row"
                options={avatarOptions}
                value={selectedVariant?.id ?? null}
                onChange={(v) => onUpdateAvatarVariant(character.id, v)}
              />
            </ProgressSection>
          )}

          <ProgressSection
            label="Motive"
            value={`${character.motiveLevel} / ${SP_MOTIVE_MAX_LEVEL}`}
          >
            <Select
              name={`motive-${character.id}`}
              size="sm"
              value={character.motiveId ?? ''}
              placeholder="No Motive"
              options={motiveOptions}
              onChange={(v) => onUpdateMotive(character.id, { motiveId: v || null })}
            />
            <LevelSlider
              name={`motive-level-${character.id}`}
              value={character.motiveLevel}
              min={1}
              max={SP_MOTIVE_MAX_LEVEL}
              onChange={(n) => onUpdateMotive(character.id, { motiveLevel: n })}
            />
            <span className="section-sublabel">Rank</span>
            <SegmentedButtons
              className="motive-rank-row"
              options={MOTIVE_RANK_OPTIONS}
              value={String(character.motiveRank)}
              coloring="investment"
              size="compact"
              onChange={(v) => onUpdateMotive(character.id, { motiveRank: Number(v) })}
            />
          </ProgressSection>

          <ProgressSection label="Preferred Motives">
            <PreferenceChain
              variant="ranked-list"
              values={character.motivePreferences}
              options={motiveOptions}
              onChange={(prefs) => onUpdateMotivePreferences(character.id, prefs)}
              namePrefix={`motive-pref-${character.id}`}
              addLabel="+ Add Motive"
            />
          </ProgressSection>
        </>
      }
    />
  );
}
