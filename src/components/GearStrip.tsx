import type { PieceRating } from '@/utils/scoring';
import '@/components/GearRating.css';

interface GearStripProps<S extends string | number> {
  /** The gear's piece ratings (`rateRelics` etc.); `null` when no target is set. */
  ratings: PieceRating<S>[] | null;
  /** Full slot name, as on the slot card. */
  slotLabel: (slot: S) => string;
  /** Shorter visible name for narrow cells; must be part of the full name. */
  shortLabel?: (slot: S) => string;
  /** Labelled groups for games whose slots draw from separate target sets. */
  groups?: { label: string; slots: readonly S[] }[];
}

/** Scrolls the slot's card into view in the same dialog and focuses its header. */
function jumpToSlot(from: HTMLElement, slot: string | number) {
  const card = from
    .closest('.modal-content')
    ?.querySelector<HTMLElement>(`.equip-slot-card[data-slot="${slot}"]`);
  card?.scrollIntoView?.({ block: 'start' });
  card?.querySelector<HTMLElement>('.equip-slot-header')?.focus({ preventScroll: true });
}

/**
 * Overview above the Equip tab's scrolling slots (`EquipmentEditorShell`
 * `equipHeader`): one grade per piece and the two slots to farm first. Each cell
 * jumps to its slot card, which must carry `data-slot` and a `GearSlotSummary`.
 */
export function GearStrip<S extends string | number>({
  ratings,
  slotLabel,
  shortLabel = slotLabel,
  groups,
}: GearStripProps<S>) {
  if (!ratings) {
    return (
      <p className="gear-strip-note gear-strip-prompt">
        No target set. Add one in Build Preferences to see how good each piece is.
      </p>
    );
  }

  const cell = (rating: PieceRating<S>) => {
    const { slot, isEmpty, grade, farmRank } = rating;
    const status = isEmpty ? 'empty' : grade ? `grade ${grade}` : 'not graded';
    const mark = farmRank === 1 ? ', farm first' : farmRank === 2 ? ', farm second' : '';
    return (
      <li key={slot} className="gear-strip-item">
        <button
          type="button"
          className={`gear-strip-cell ${farmRank ? 'is-marked' : ''}`}
          aria-label={`${slotLabel(slot)}, ${status}${mark}`}
          onClick={(e) => jumpToSlot(e.currentTarget, slot)}
        >
          <span className="gear-strip-slot">{shortLabel(slot)}</span>
          {isEmpty ? (
            <span className="gear-strip-empty">Empty</span>
          ) : (
            <span className={`gear-grade ${grade ? `grade-${grade.toLowerCase()}` : ''}`}>
              {grade || '–'}
            </span>
          )}
          <span className="gear-strip-mark">
            {farmRank === 1 ? 'Farm 1st' : farmRank === 2 ? 'Farm 2nd' : ''}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="gear-strip">
      <p className="gear-strip-note">How well each piece matches your target</p>
      <div className="gear-strip-groups">
        {groups ? (
          groups.map(({ label, slots }) => (
            <div key={label} className="gear-strip-group" style={{ flexGrow: slots.length }}>
              <span className="gear-strip-group-label">{label}</span>
              <ul className="gear-strip-cells" aria-label={label}>
                {ratings.filter((r) => slots.includes(r.slot)).map(cell)}
              </ul>
            </div>
          ))
        ) : (
          <ul className="gear-strip-cells" aria-label="Gear">
            {ratings.map(cell)}
          </ul>
        )}
      </div>
    </div>
  );
}
