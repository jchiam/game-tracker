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
   * Equipment-match score (0–100) for the grade corner and temper edge.
   * Omitted (unscored game) or negative (insufficient data): neither renders.
   */
  score?: number;
  /** Completion percentage (0–100, unrounded); omitted renders none. */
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
 * completion, and the Glance Ladder, plus the grade corner and temper edge for games that
 * score equipment. Read-only — activating it opens the card sheet, never
 * changes the entity.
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
  const scored = score !== undefined && score >= 0;
  const grade = scored ? getScoreGrade(score) : '';
  const ladderText = ladder.kind === 'built' ? GLANCE_BUILT_LABEL : ladder.label;
  const icon = ladder.kind === 'ladder' ? ladder.icon : undefined;
  const temperStyle = scored
    ? ({ '--temper': getProgressStyle(score, 0, 100).color } as CSSProperties)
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
      className={`roster-tile${scored ? ' has-temper-edge' : ''}${heldReason ? ' is-held' : ''}${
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
          <span
            className="roster-tile-completion"
            style={{ color: getProgressStyle(completion, 0, 100).color }}
          >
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
