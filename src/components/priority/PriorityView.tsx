import type { Session } from '@supabase/supabase-js';
import type { CompletionPart } from '@/utils/completion';
import type { Party } from '@/types';
import {
  buildPriority,
  type GapRule,
  type GlanceConfig,
  type PriorityEntity,
} from '@/utils/buildPriority';
import { AuthGate } from '@/components/AuthGate';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { StatChip } from '@/components/StatChip';
import { tierClass } from '@/components/priority/tierClass';
import '@/styles/party.css';
import './PriorityView.css';

/**
 * Per-game adapter for the shared Priority view (Build Priority in
 * CONTEXT.md). Everything that varies between games is data here.
 */
export interface PriorityViewConfig<E extends PriorityEntity> {
  /** The game's Gap Rules, in chip order. */
  rules: GapRule<E>[];
  /** Resolves the face image shown on a row (and on a compact roster tile). */
  resolveImage: (entity: E) => string;
  /**
   * Compact roster tile content (`shared-compact-roster`): glance order over
   * `rules` ids, level, and optional equipment score. Every roster-modality
   * game declares it.
   */
  glance?: GlanceConfig<E>;
  /** Completion parts for the compact roster tile (`shared-completion-percent`). */
  completion?: readonly CompletionPart<E>[];
  nouns: {
    /** Lowercase plural party noun: 'lineups' | 'parties'. */
    partiesLower: string;
    /** Label of the page's party tab, named in the no-parties empty state. */
    partiesTab: string;
  };
}

interface PriorityViewProps<E extends PriorityEntity> {
  config: PriorityViewConfig<E>;
  parties: Party[];
  entities: E[];
  session: Session | null;
  isAuthLoading: boolean;
  /** True while the roster or the parties are still loading. */
  isLoading: boolean;
  /** True when the roster or the parties failed to load. */
  isLoadError: boolean;
  onRetry: () => void;
  onSignIn: () => void;
  /** Row activation — the page opens the entity in its roster view. */
  onOpenEntity: (entity: E) => void;
}

/**
 * Shared Priority view for every roster-modality game: the Build Priority as
 * tier groups of ranked, read-only rows. It derives everything from the
 * parties and roster it is handed and changes neither.
 */
export function PriorityView<E extends PriorityEntity>({
  config,
  parties,
  entities,
  session,
  isAuthLoading,
  isLoading,
  isLoadError,
  onRetry,
  onSignIn,
  onOpenEntity,
}: PriorityViewProps<E>) {
  if (isAuthLoading) return <LoadingState label="Checking sign-in…" />;
  if (!session) return <AuthGate onSignIn={onSignIn} />;
  if (isLoading) return <LoadingState label="Loading your priorities…" />;
  if (isLoadError) {
    return <ErrorState message="Couldn't load your priorities." onRetry={onRetry} />;
  }

  const { nouns } = config;
  if (parties.length === 0) {
    return (
      <div className="empty-state">
        <p>
          No {nouns.partiesLower} yet. Create one in the {nouns.partiesTab} view to build a priority
          list.
        </p>
      </div>
    );
  }

  const groups = buildPriority(parties, entities, config.rules);
  if (groups.length === 0) {
    return (
      <div className="empty-state">
        <p>Nothing left to build. Every member of your {nouns.partiesLower} is finished.</p>
      </div>
    );
  }

  return (
    <div className="priority-view">
      {groups.map((group) => (
        <section key={group.tier ?? 'untiered'} className="priority-group">
          <h2 className={`priority-tier ${tierClass(group.tier)}`}>{group.tier ?? 'Untiered'}</h2>
          <ol className="priority-list">
            {group.rows.map((row) => (
              <li key={row.entity.id}>
                <button
                  type="button"
                  className="priority-row"
                  title={`Open ${row.entity.name} in the roster`}
                  onClick={() => onOpenEntity(row.entity)}
                >
                  <span className="priority-rank">{row.rank}</span>
                  <img
                    className="priority-face"
                    src={config.resolveImage(row.entity)}
                    alt=""
                    loading="lazy"
                  />
                  <span className="priority-main">
                    <span className="priority-name">{row.entity.name}</span>
                    <span className="priority-gaps">
                      {row.gaps.map((gap) => (
                        <StatChip key={gap.id} label={gap.label} icon={gap.icon} />
                      ))}
                    </span>
                  </span>
                  <span className="priority-parties">{row.parties.join(', ')}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
