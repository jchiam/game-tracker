import { useId, type ReactNode } from 'react';
import type { Party } from '@/types';
import { buildGrindBrief, buildPriority, type PriorityEntity } from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { tierClass } from '@/components/priority/tierClass';
import { StatChip } from '@/components/StatChip';
import '@/styles/party.css';
import './PriorityView.css';
import './GrindBrief.css';

interface GrindBriefProps<E extends PriorityEntity> {
  /** The game's Priority view config — the brief needs nothing of its own. */
  config: PriorityViewConfig<E>;
  parties: Party[];
  entities: E[];
  /** Row activation — the page opens the entity in its roster view. */
  onOpenEntity: (entity: E) => void;
  /** Switches the page to its Priority view. */
  onOpenPriority: () => void;
  /** Heading text; the Grind Dashboard names the game here. */
  title?: ReactNode;
}

/**
 * Grind Brief (CONTEXT.md): the landing-view strip naming the next few party
 * members with work that can be farmed, each with its farmable gaps only.
 * Derived on every render from the parties and roster it is handed; read-only.
 * Renders nothing when it has no rows — `RosterPageLayout` owns where it sits
 * and when a search or filter hides it.
 */
export function GrindBrief<E extends PriorityEntity>({
  config,
  parties,
  entities,
  onOpenEntity,
  onOpenPriority,
  title = 'Grind Next',
}: GrindBriefProps<E>) {
  // Unique per instance: the Grind Dashboard renders one brief per game.
  const titleId = useId();
  const rows = buildGrindBrief(buildPriority(parties, entities, config.rules));
  if (rows.length === 0) return null;

  return (
    <section className="grind-brief" aria-labelledby={titleId}>
      <div className="grind-brief-header">
        <h2 id={titleId} className="grind-brief-title">
          {title}
        </h2>
        <button type="button" className="grind-brief-more" onClick={onOpenPriority}>
          All priorities
        </button>
      </div>
      <ol className="grind-brief-list">
        {rows.map((row) => (
          <li key={row.entity.id}>
            <button
              type="button"
              className="priority-row grind-brief-row"
              title={`Open ${row.entity.name} in the roster`}
              onClick={() => onOpenEntity(row.entity)}
            >
              <img
                className="priority-face"
                src={config.resolveImage(row.entity)}
                alt=""
                loading="lazy"
              />
              <span className="priority-main">
                <span className="grind-brief-heading">
                  <span className="priority-name">{row.entity.name}</span>
                  <span className={`grind-brief-tier ${tierClass(row.tier)}`}>
                    {row.tier ?? 'Untiered'}
                  </span>
                </span>
                <span className="priority-gaps">
                  {row.gaps.map((gap) => (
                    <StatChip key={gap.id} label={gap.label} icon={gap.icon} />
                  ))}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
