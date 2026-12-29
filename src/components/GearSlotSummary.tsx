import type { MatchLine, MatchState, PieceRating, SubLine } from '@/utils/scoring';
import '@/components/GearRating.css';

interface GearSlotSummaryProps {
  /** Slot name shown as the card's header. */
  label: string;
  /** The slot's rating; omitted when no target is set, which leaves only the header. */
  rating?: PieceRating<string | number>;
  setLabel: (setId: string) => string;
  /** Defaults to the stat id, for games whose ids are display strings. */
  statLabel?: (stat: string) => string;
}

const STATES: Record<MatchState, { icon: string; text: string }> = {
  right: { icon: '✓', text: 'Right' },
  partly: { icon: '~', text: 'Partly right' },
  wrong: { icon: '✗', text: 'Wrong' },
};

function Line({ name, state, text }: { name: string; state: MatchState; text: string }) {
  return (
    <li className={`gear-line is-${state}`}>
      <span className="gear-line-state" role="img" aria-label={STATES[state].text}>
        {STATES[state].icon}
      </span>{' '}
      <span className="gear-line-name">{name}</span> <span>{text}</span>
    </li>
  );
}

const matchText = ({ equipped, wanted }: MatchLine, label: (id: string) => string) =>
  wanted.length > 0 ? `want ${wanted.map(label).join(' or ')}` : equipped.map(label).join(', ');

function subText({ met, total, missing, alsoCounts }: SubLine, label: (id: string) => string) {
  // `total` is 0 when the main stat uses up the only wanted substat.
  const count = total > 0 ? [`${met} of ${total}`] : [];
  const need = total - met;
  const list = missing.map(label).join(', ');
  if (missing.length > need) count.push(`needs ${need} of ${list}`);
  else if (missing.length > 0) count.push(`missing ${list}`);
  if (alsoCounts.length > 0) {
    const counts = alsoCounts.length === 1 ? 'counts' : 'count';
    count.push(`${alsoCounts.map(label).join(', ')} also ${counts}`);
  }
  return count.join(', ');
}

/**
 * Header of one equipment slot card: the slot name, the piece's grade and farm
 * mark, and a line per judged criterion saying what is right and what to look
 * for instead. The header takes focus when `GearStrip` jumps to the slot.
 */
export function GearSlotSummary({
  label,
  rating,
  setLabel,
  statLabel = (stat) => stat,
}: GearSlotSummaryProps) {
  const { isEmpty, grade, farmRank, set, main, sub } = rating ?? {};
  return (
    <div className="gear-slot-summary">
      <div className="equip-slot-header" tabIndex={-1}>
        {label}
        {farmRank && (
          <>
            {' '}
            <span className="gear-farm-mark">{farmRank === 1 ? 'Farm first' : 'Farm second'}</span>
          </>
        )}
        {isEmpty && (
          <>
            {' '}
            <span className="gear-slot-empty">Empty</span>
          </>
        )}
        {grade && (
          <>
            {' '}
            <span
              className={`gear-grade grade-${grade.toLowerCase()}`}
              role="img"
              aria-label={`Grade ${grade}`}
            >
              {grade}
            </span>
          </>
        )}
      </div>
      {(set || main || sub) && (
        <ul className="gear-lines" aria-label={`${label} match`}>
          {set && <Line name="Set" state={set.state} text={matchText(set, setLabel)} />}
          {main && <Line name="Main" state={main.state} text={matchText(main, statLabel)} />}
          {sub && <Line name="Subs" state={sub.state} text={subText(sub, statLabel)} />}
        </ul>
      )}
    </div>
  );
}
