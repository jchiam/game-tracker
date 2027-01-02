import {
  R1999_MAX_EUPHORIA,
  R1999_MAX_LEVEL,
  R1999_MAX_RESONANCE,
  R1999_PSYCHUBE_MAX_AMPLIFICATION,
  R1999_PSYCHUBE_MAX_LEVEL,
} from '@/hooks/reverse1999/arcanistLimits';
import type { R1999TrackedArcanist } from '@/types';
import { ALL_ARCANISTS } from '@/data/reverse1999/arcanists';
import { ALL_PSYCHUBES } from '@/data/reverse1999/psychubes';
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
import { R1999_COMPLETION_PARTS } from '@/pages/reverse1999/completionWeights';
import { getProgressStyle } from '@/utils/progressGradient';
import { resolvePsychubeRank } from './psychubeMatch';
import './ArcanistCard.css';

const PORTRAIT_OPTIONS = [0, 1, 2, 3, 4, 5].map((level) => ({
  value: String(level),
  label: `P${level}`,
  modifier: level === 0 ? 'portrait-reset' : undefined,
}));
const EUPHORIA_OPTIONS = [0, 1, 2, 3, 4].map((stage) => ({
  value: String(stage),
  label: `E${stage}`,
}));
const AMPLIFICATION_OPTIONS = Array.from({ length: R1999_PSYCHUBE_MAX_AMPLIFICATION }, (_, i) => ({
  value: String(i + 1),
  label: `A${i + 1}`,
}));
// Any arcanist can equip any psychube, so the picker and the ranking share one list.
const PSYCHUBE_OPTIONS = ALL_PSYCHUBES.map((p) => ({
  value: p.name,
  label: `${p.name} (${p.rarity}★)`,
}));

interface ArcanistCardProps {
  arcanist: R1999TrackedArcanist;
  onRemove: (id: string, e: React.MouseEvent) => void;
  onUpdateLevel: (id: string, level: number) => void;
  onUpdatePortrait: (id: string, portraitLevel: number) => void;
  onUpdateResonance: (id: string, resonanceLevel: number) => void;
  onUpdateEuphoriaStage: (id: string, stage: number) => void;
  onUpdatePsychube: (id: string, psychubeName: string | null, psychubeLevel: number) => void;
  onUpdatePsychubeAmplification: (id: string, level: number) => void;
  onUpdatePsychubePreferences: (id: string, preferences: string[]) => void;
  onToggleFavorite: (id: string, value: boolean) => void;
  /** Projection-stability release point — fired on the ✓ edit collapse. */
  onEditCommit?: () => void;
  /** Expand into edit mode on its own — see GameCardShell `autoEdit`. */
  autoEdit?: boolean;
  /** Shown in the compact roster's card sheet — see GameCardShell `inSheet`. */
  inSheet?: boolean;
  /** Ghost-tag copy while the card is held; null renders a normal card. */
  heldReason?: string | null;
  /** Plays the exit animation after an evicting release. */
  isExiting?: boolean;
  /** Commits the eviction when the exit animation completes. */
  onExitEnd?: () => void;
}

export function ArcanistCard({
  arcanist,
  onRemove,
  onUpdateLevel,
  onUpdatePortrait,
  onUpdateResonance,
  onUpdateEuphoriaStage,
  onUpdatePsychube,
  onUpdatePsychubeAmplification,
  onUpdatePsychubePreferences,
  onToggleFavorite,
  onEditCommit,
  autoEdit,
  inSheet,
  heldReason,
  isExiting,
  onExitEnd,
}: ArcanistCardProps) {
  const staticArcanist = ALL_ARCANISTS.find((a) => a.name === arcanist.name);
  const hasEuphoria = staticArcanist?.hasEuphoria ?? false;

  const selectedPsychube = arcanist.psychubeName
    ? (ALL_PSYCHUBES.find((p) => p.name === arcanist.psychubeName) ?? null)
    : null;

  // Progress color styles per dimension
  const levelPs = getProgressStyle(arcanist.level, 1, 60);
  const portraitPs = getProgressStyle(arcanist.portraitLevel, 0, 5);
  const resonancePs = getProgressStyle(arcanist.resonanceLevel, 0, 15);
  const euphoriaPs = getProgressStyle(arcanist.euphoriaStage, 0, R1999_MAX_EUPHORIA);
  // Psychube line: name always teal (100%), level/amp colored individually
  const psychubeNamePs = arcanist.psychubeName
    ? getProgressStyle(60, 1, 60)
    : getProgressStyle(0, 0, 1); // rust when unequipped
  const psychubeLevelPs = arcanist.psychubeName
    ? getProgressStyle(arcanist.psychubeLevel, 1, 60)
    : getProgressStyle(arcanist.psychubeLevel, 1, 60); // always based on actual level
  const psychubeAmpPs = arcanist.psychubeName
    ? getProgressStyle(arcanist.psychubeAmplification, 1, R1999_PSYCHUBE_MAX_AMPLIFICATION)
    : getProgressStyle(0, 0, 1); // rust when unequipped

  // Match badge: where the equipped psychube ranks in the preference list.
  const prefCount = arcanist.psychubePreferences.length;
  const psychubeRank = resolvePsychubeRank(arcanist.psychubeName, arcanist.psychubePreferences);
  // First choice reads full/teal; lower ranks step toward rust; not-listed = off-build rust.
  const psychubeMatchPs =
    psychubeRank === null
      ? getProgressStyle(0, 0, 1)
      : getProgressStyle(prefCount - psychubeRank, 0, prefCount);
  const psychubeMatchLabel = psychubeRank === null ? 'Off-build' : `#${psychubeRank + 1}`;

  const completion = calculateCompletion(arcanist, R1999_COMPLETION_PARTS);

  return (
    <GameCardShell
      name={arcanist.name}
      imageUrl={arcanist.imageUrl}
      entityNoun="Arcanist"
      isFavorited={arcanist.isFavorited}
      onToggleFavorite={(value) => onToggleFavorite(arcanist.id!, value)}
      onRemove={(e) => onRemove(arcanist.id!, e)}
      onEditCommit={onEditCommit}
      autoEdit={autoEdit}
      inSheet={inSheet}
      heldReason={heldReason}
      isExiting={isExiting}
      onExitEnd={onExitEnd}
      completion={completion}
      headerExtra={<BuildReadout completion={completion} />}
      badges={
        <>
          <GameBadge
            label={arcanist.afflatus}
            variant="afflatus"
            modifier={arcanist.afflatus.toLowerCase()}
          />
          <GameBadge
            label={arcanist.damageType}
            variant="damage"
            modifier={arcanist.damageType.toLowerCase()}
          />
        </>
      }
      summaryStats={
        <>
          <StatChip
            label={`Lv ${arcanist.level}`}
            style={{ color: levelPs.color, borderColor: levelPs.borderColor }}
          />
          <StatChip
            label={`P${arcanist.portraitLevel}`}
            style={{ color: portraitPs.color, borderColor: portraitPs.borderColor }}
          />
          <StatChip
            label={`R${arcanist.resonanceLevel}`}
            style={{ color: resonancePs.color, borderColor: resonancePs.borderColor }}
          />
          {hasEuphoria && (
            <StatChip
              label={`E${arcanist.euphoriaStage}`}
              style={{ color: euphoriaPs.color, borderColor: euphoriaPs.borderColor }}
            />
          )}
        </>
      }
      summaryLine={
        selectedPsychube ? (
          <span className="psychube-line">
            <span className="psychube-line-name" style={{ color: psychubeNamePs.color }}>
              {selectedPsychube.name}
            </span>
            <span style={{ color: psychubeLevelPs.color }}>
              &nbsp;·&nbsp;Lv&nbsp;{arcanist.psychubeLevel}
            </span>
            <span style={{ color: psychubeAmpPs.color }}>
              &nbsp;·&nbsp;A{arcanist.psychubeAmplification}
            </span>
            {prefCount > 0 && (
              <span
                className="pref-match-badge"
                style={{ color: psychubeMatchPs.color, borderColor: psychubeMatchPs.borderColor }}
                title="Equipped Psychube vs preferred"
              >
                {psychubeMatchLabel}
              </span>
            )}
          </span>
        ) : (
          <span className="no-psychube" style={{ color: psychubeNamePs.color }}>
            —
          </span>
        )
      }
      editBody={
        <>
          <ProgressSection label="Level" value={`${arcanist.level} / 60`}>
            <LevelSlider
              name={`level-${arcanist.id}`}
              value={arcanist.level}
              min={1}
              max={R1999_MAX_LEVEL}
              onChange={(n) => onUpdateLevel(arcanist.id!, n)}
            />
          </ProgressSection>

          <ProgressSection label="Portrait Level" value={`${arcanist.portraitLevel} / 5`}>
            <SegmentedButtons
              className="portrait-row"
              options={PORTRAIT_OPTIONS}
              value={String(arcanist.portraitLevel)}
              coloring="investment"
              onChange={(v) => onUpdatePortrait(arcanist.id!, Number(v))}
            />
          </ProgressSection>

          <ProgressSection
            label="Resonance Level"
            value={`${arcanist.resonanceLevel} / ${R1999_MAX_RESONANCE}`}
          >
            <LevelSlider
              name={`resonance-${arcanist.id}`}
              value={arcanist.resonanceLevel}
              min={0}
              max={R1999_MAX_RESONANCE}
              onChange={(n) => onUpdateResonance(arcanist.id!, n)}
            />
          </ProgressSection>

          {hasEuphoria && (
            <ProgressSection label="Euphoria">
              <SegmentedButtons
                className="euphoria-row"
                options={EUPHORIA_OPTIONS}
                value={String(arcanist.euphoriaStage)}
                coloring="investment"
                onChange={(v) => onUpdateEuphoriaStage(arcanist.id!, Number(v))}
              />
            </ProgressSection>
          )}

          <ProgressSection label="Psychube" value={`${arcanist.psychubeLevel} / 60`}>
            <Select
              name={`psychube-${arcanist.id}`}
              size="sm"
              value={arcanist.psychubeName ?? ''}
              placeholder="No Psychube"
              options={PSYCHUBE_OPTIONS}
              onChange={(v) => onUpdatePsychube(arcanist.id!, v || null, arcanist.psychubeLevel)}
            />
            <LevelSlider
              name={`psychube-level-${arcanist.id}`}
              value={arcanist.psychubeLevel}
              min={1}
              max={R1999_PSYCHUBE_MAX_LEVEL}
              onChange={(n) => onUpdatePsychube(arcanist.id!, arcanist.psychubeName, n)}
            />
            <span className="section-sublabel">Amplify</span>
            <SegmentedButtons
              options={AMPLIFICATION_OPTIONS}
              value={String(arcanist.psychubeAmplification)}
              coloring="investment"
              size="compact"
              onChange={(v) => onUpdatePsychubeAmplification(arcanist.id!, Number(v))}
            />
          </ProgressSection>

          <ProgressSection label="Preferred Psychubes">
            <PreferenceChain
              variant="ranked-list"
              values={arcanist.psychubePreferences}
              options={PSYCHUBE_OPTIONS}
              onChange={(prefs) => onUpdatePsychubePreferences(arcanist.id!, prefs)}
              namePrefix={`psychube-pref-${arcanist.id}`}
              addLabel="+ Add Psychube"
            />
          </ProgressSection>
        </>
      }
    />
  );
}
