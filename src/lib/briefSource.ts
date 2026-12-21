import type { Party } from '@/types';
import type { PriorityEntity } from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';

/**
 * What the Grind Dashboard needs from one roster-modality game (Grind Dashboard
 * in CONTEXT.md): the Priority config its page hands the Grind Brief, and
 * loaders for the user's live tracked entities and parties. Declared per game
 * in `src/pages/<game>/briefSource.ts` and loaded lazily through `Game.brief`.
 */
export interface BriefSource<E extends PriorityEntity = PriorityEntity> {
  config: PriorityViewConfig<E>;
  /** Live (not soft-deleted) tracked entities. */
  loadRoster: (userId: string) => Promise<E[]>;
  loadParties: (userId: string) => Promise<Party[]>;
}

/**
 * Types one game's source against its own entity, then erases the entity type
 * so `GAMES` can hold every game's source in one field. Safe: the dashboard
 * only hands a source's loaded entities back to that same source's config.
 */
export function defineBriefSource<E extends PriorityEntity>(source: BriefSource<E>): BriefSource {
  return source as unknown as BriefSource;
}
