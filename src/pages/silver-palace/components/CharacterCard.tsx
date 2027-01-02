import { useState } from 'react';
import type { SpMotivePatch, SpTrackedCharacter } from '@/types';
import { ALL_SP_MOTIVES } from '@/data/silver-palace/motives';
import {
  SP_IMPLEMENT_SLOT_GLYPHS,
  SP_IMPLEMENT_SLOT_LABELS,
  type SpImplementSlot,
} from '@/data/silver-palace/implements';
import { GameBadge } from '@/components/GameBadge';
import { GameCardShell } from '@/components/GameCardShell';
import { LevelSlider } from '@/components/LevelSlider';
import { PreferenceChain } from '@/components/PreferenceChain';
import { ProgressSection } from '@/components/ProgressSection';
import { SegmentedButtons } from '@/components/SegmentedButtons';
import { Select } from '@/components/Select';
import { StatChip } from '@/components/StatChip';
import { BuildReadout } from '@/components/BuildReadout';
import { calculateCompletion } from '@/utils/completion';
import { SP_COMPLETION_PARTS } from '@/pages/silver-palace/completionWeights';
import { getProgressStyle } from '@/utils/progressGradient';
import { getSpImplementSetIconUrl } from '@/lib/imagekit';
import {
  SP_MAX_LEVEL,
  SP_MAX_METHOD_PROGRESS,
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
import {
  findImplementSet,
  formatImplementMatch,
  implementDigest,
  implementMatchProgress,
  implementSlots,
  resolveImplementMatch,
  type ImplementSlotState,
} from '@/pages/silver-palace/components/implementMatch';
import { sortMotivesForDisplay } from '@/pages/silver-palace/components/motiveSort';
import '@/pages/silver-palace/components/CharacterCard.css';

// Psyche is a single rung 0–6: P0 is the base state, P1–P6 the duplicate unlocks.
const PSYCHE_OPTIONS = Array.from({ length: SP_MAX_PSYCHE + 1 }, (_, p) => ({
  value: String(p),
  label: formatPsyche(p),
}));

// Methods are a monotone two-milestone progression, mirroring the ZZZ skills
// shape: all four reach Lv. 9 first, then rare items unlock Lv. 10. Those items
// vary by Character, so no item is named or pictured.
// Deselecting the active milestone returns to 0.
const METHOD_OPTIONS = [
  { value: '1', label: 'Lv9' },
  { value: '2', label: 'Lv10' },
];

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
  onUpdateMethodProgress: (id: string, value: number) => void;
  onUpdateAvatarVariant: (id: string, variantId: string | null) => void;
  onUpdateMotive: (id: string, patch: SpMotivePatch) => void;
  onUpdateMotivePreferences: (id: string, preferences: string[]) => void;
  onToggleFavorite: (id: string, value: boolean) => void;
  /** Opens the Implement editor anchored to slot. */
  onOpenImplements: (id: string, slot: SpImplementSlot) => void;
  /** Projection-stability release point — fired on the ✓ edit collapse. */
  onEditCommit?: () => void;
  /** Expand into edit mode on its own — see GameCardShell `autoEdit`. */
  autoEdit?: boolean;
  /** Shown in the compact roster's card sheet — see GameCardShell `inSheet`. */
  inSheet?: boolean;
}

export function CharacterCard({
  character,
  onRemove,
  onUpdateLevel,
  onUpdatePsyche,
  onUpdateMethodProgress,
  onUpdateAvatarVariant,
  onUpdateMotive,
  onUpdateMotivePreferences,
  onToggleFavorite,
  onOpenImplements,
  onEditCommit,
  autoEdit,
  inSheet,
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

  // Implements: the set digest and its badge against the preferred sets.
  const digest = implementDigest(character);
  const implementMatch = resolveImplementMatch(character);
  const implementMatchPs = implementMatch
    ? getProgressStyle(
        ...implementMatchProgress(implementMatch, character.implementSetPreferences.length),
      )
    : null;
  const equippedColor = getProgressStyle(1, 0, 1).color;
  const emptyColor = getProgressStyle(0, 0, 1).color;
  const hasImplementTarget =
    character.implementSetPreferences.length > 0 || character.implementComments !== '';

  // Investment chips share the cross-game rust→teal gradient.
  const levelPs = getProgressStyle(character.level, 1, SP_MAX_LEVEL);
  const psychePs = getProgressStyle(character.psyche, 0, SP_MAX_PSYCHE);
  const methodGated = character.methodProgress === 1;
  const methodsPs = getProgressStyle(character.methodProgress, 0, SP_MAX_METHOD_PROGRESS);
  // Motive line: name teal when equipped / rust when empty; level and rank by their own rungs.
  const motiveNamePs = getProgressStyle(character.motiveId ? 1 : 0, 0, 1);
  const motiveLevelPs = getProgressStyle(character.motiveLevel, 1, SP_MOTIVE_MAX_LEVEL);
  const motiveRankPs = getProgressStyle(
    character.motiveRank,
    SP_MOTIVE_MIN_RANK,
    SP_MOTIVE_MAX_RANK,
  );

  const completion = calculateCompletion(character, SP_COMPLETION_PARTS);

  return (
    <GameCardShell
      name={character.name}
      imageUrl={resolveCharacterImage(character, character.avatarVariant)}
      entityNoun="Character"
      isFavorited={character.isFavorited}
      onToggleFavorite={(value) => onToggleFavorite(character.id, value)}
      onEditCommit={onEditCommit}
      autoEdit={autoEdit}
      inSheet={inSheet}
      onRemove={(e) => onRemove(character.id, e)}
      completion={completion}
      headerExtra={<BuildReadout completion={completion} />}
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
          {character.methodProgress > 0 && (
            <StatChip
              label={methodGated ? 'Gated' : 'Methods ✓'}
              style={{ color: methodsPs.color, borderColor: methodsPs.borderColor }}
            />
          )}
        </>
      }
      summaryLine={[
        // Line 1: Motive readout.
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
        </>,
        // Line 2: Implement set digest — always rendered so collapsed heights stay uniform.
        <>
          {digest.length > 0 ? (
            digest.map((g, i) => (
              <span key={g.setId} style={{ color: equippedColor }}>
                {i > 0 && <>&nbsp;&middot;&nbsp;</>}
                {g.label} ×{g.count}
              </span>
            ))
          ) : (
            <span className="no-implements" style={{ color: emptyColor }}>
              &mdash;
            </span>
          )}
          {implementMatch && implementMatchPs && (
            <span
              className="pref-match-badge"
              style={{ color: implementMatchPs.color, borderColor: implementMatchPs.borderColor }}
              title="Equipped Implements vs preferred sets"
            >
              {formatImplementMatch(implementMatch)}
            </span>
          )}
        </>,
      ]}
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

          <ProgressSection
            label="Methods"
            value={
              character.methodProgress === SP_MAX_METHOD_PROGRESS
                ? 'Maxed'
                : methodGated
                  ? 'Gated'
                  : '—'
            }
          >
            <SegmentedButtons
              className="methods-row"
              options={METHOD_OPTIONS}
              value={character.methodProgress > 0 ? String(character.methodProgress) : null}
              coloring="investment"
              allowDeselect
              onChange={(v) => onUpdateMethodProgress(character.id, v === null ? 0 : Number(v))}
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

          {/* ── Implements (slot grid + Target Build) ───────── */}
          <div className="card-section-group">
            <div className="card-section-group-header">Implements</div>

            <ProgressSection label="Slots">
              <div className="equip-slot-grid">
                {implementSlots(character).map((state) => (
                  <ImplementSlotCell
                    // Keyed by set too, so a new set retries its icon after a failed one.
                    key={`${state.slot}:${state.setId ?? ''}`}
                    state={state}
                    onClick={() => onOpenImplements(character.id, state.slot)}
                  />
                ))}
              </div>
            </ProgressSection>

            {hasImplementTarget && (
              <ProgressSection label="Target Build" className="build-prefs-display">
                <div className="prefs-display-grid">
                  {character.implementSetPreferences.length > 0 && (
                    <div className="pref-display-row">
                      <span className="pref-display-label">Sets</span>
                      <div className="pref-display-chain">
                        {character.implementSetPreferences.map((setId) => (
                          <span key={setId} className="pref-stat-badge">
                            {findImplementSet(setId)?.name ?? setId}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {character.implementComments && (
                    <div className="pref-display-row build-comments-row">
                      <div className="pref-comments-text">{character.implementComments}</div>
                    </div>
                  )}
                </div>
              </ProgressSection>
            )}
          </div>
        </>
      }
    />
  );
}

interface ImplementSlotCellProps {
  state: ImplementSlotState;
  onClick: () => void;
}

/**
 * One cell of the Implement slot grid: the set icon when the slot holds a
 * catalog set, the slot glyph otherwise. A set icon that fails to load falls
 * back to the glyph, still in the active state.
 */
function ImplementSlotCell({ state, onClick }: ImplementSlotCellProps) {
  const { slot, setId, set } = state;
  const [imageFailed, setImageFailed] = useState(false);
  const label = SP_IMPLEMENT_SLOT_LABELS[slot];
  const title = setId === null ? label : `${label} - ${set?.name ?? setId}`;
  return (
    <div
      className={`equip-slot-cell ${setId !== null ? 'active' : ''}`}
      title={title}
      data-slot={slot}
      onClick={onClick}
    >
      {set && !imageFailed ? (
        <img
          src={getSpImplementSetIconUrl(set.imageUrl)}
          alt={set.name}
          className="equip-slot-img"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="equip-slot-icon">{SP_IMPLEMENT_SLOT_GLYPHS[slot]}</span>
      )}
    </div>
  );
}
