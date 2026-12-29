import type { CSSProperties, Ref } from 'react';
import { getProgressStyle } from '@/utils/progressGradient';
import { displayCompletion } from '@/utils/completion';
import { getScoreGrade } from '@/utils/scoring';
import { GLANCE_BUILT_LABEL, type GlanceLadder } from '@/utils/buildPriority';
import '@/components/RosterTile.css';

interface RosterTileProps {
  name: string;
  /** Resolved portrait URL — the Priority config's face crop. */
  imageUrl: string;
  level: number;
  /** The entity's Glance Ladder (`resolveGlance`). */
  ladder: GlanceLadder;
  /**
   * Equipment-match score (0–100) for the grade corner. Omitted
   * (unscored game) or negative (insufficient data): no grade renders.
   */
  score?: number;
  /** Completion percentage (0–100, unrounded) and temper edge; omitted renders neither. */
  completion?: number;
  /** Non-null dims the tile — its card is held by projection stability. */
  heldReason?: string | null;
  /** Plays the exit animation — the entity was released while no longer matching. */
  isExiting?: boolean;
  /** Fired when the exit animation completes. */
  onExitEnd?: () => void;
  /** Opens the card sheet for this entity. */
  onOpen: () => void;
  /** The tile button — the card sheet returns focus here when it closes. */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * A compact roster tile (`shared-compact-roster`): portrait, name, level,
 * completion (as a number and as the temper edge), and the Glance Ladder, plus
 * the grade corner for games that score equipment. Read-only — activating it
 * opens the card sheet, never changes the entity.
 */
export function RosterTile({
  name,
  imageUrl,
  level,
  ladder,
  score,
  completion,
  heldReason = null,
  isExiting = false,
  onExitEnd,
  onOpen,
  ref,
}: RosterTileProps) {
  const grade = score !== undefined ? getScoreGrade(score) : '';
  const ladderText = ladder.kind === 'built' ? GLANCE_BUILT_LABEL : ladder.label;
  const icon = ladder.kind === 'ladder' ? ladder.icon : undefined;
  const completionColor =
    completion === undefined ? undefined : getProgressStyle(completion, 0, 100).color;
  const temperStyle = completionColor
    ? ({ '--temper': completionColor } as CSSProperties)
    : undefined;
  const label = [
    name,
    `Level ${level}`,
    completion !== undefined && `${displayCompletion(completion)}% complete`,
    ladderText,
    grade && `gear grade ${grade}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <button
      ref={ref}
      type="button"
      className={`roster-tile${completionColor ? ' has-temper-edge' : ''}${heldReason ? ' is-held' : ''}${
        isExiting ? ' is-exiting' : ''
      }`}
      style={temperStyle}
      aria-label={label}
      title={heldReason ?? undefined}
      onClick={onOpen}
      onAnimationEnd={
        /* v8 ignore next 5 -- jsdom never delivers animationend; eviction is
           covered via the projection's exit fallback timer */
        isExiting
          ? (e) => {
              if (e.animationName === 'card-exit') onExitEnd?.();
            }
          : undefined
      }
    >
      <span className="roster-tile-portrait">
        <img src={imageUrl} alt="" loading="lazy" decoding="async" />
        {grade && (
          <span className={`roster-tile-grade grade-${grade.toLowerCase()}`}>
            <span className="roster-tile-grade-label">Gear</span> {grade}
          </span>
        )}
      </span>
      <span className="roster-tile-name">{name}</span>
      <span className="roster-tile-meta">
        <span className="roster-tile-level">Lv{level}</span>
        {completion !== undefined && (
          <span className="roster-tile-completion" style={{ color: completionColor }}>
            {displayCompletion(completion)}%
          </span>
        )}
      </span>
      <span className={`roster-tile-ladder${ladder.kind === 'built' ? ' is-built' : ''}`}>
        {icon && <img className="roster-tile-ladder-icon" src={icon.src} alt={icon.alt} />}
        <span className="roster-tile-ladder-text">{ladderText}</span>
      </span>
    </button>
  );
}
