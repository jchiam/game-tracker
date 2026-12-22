import { supabase } from '@/lib/supabase';
import type { PartySaveResult, StatPreference } from '@/types';
import { cacheKey, fetchShared, prefetchEntry, readEntry, refreshEntry } from '@/lib/loadCache';
import { describeSelect, type QueryDescription } from '@/lib/queryDescription';

const DB_ENABLED = !!import.meta.env.VITE_SUPABASE_URL;

/**
 * Config for one game's tracked-entity persistence. Everything that varies
 * between games is data here; the CRUD behaviour lives in the factory below.
 */
export interface RosterPersistenceConfig<TBase extends { id: string }, TTracked, TPatch> {
  /** Tracked-entity table, e.g. 'hsr_tracked_characters'. */
  table: string;
  /** FK column linking a row to its catalog entry, e.g. 'character_id'. */
  entityIdColumn: string;
  /** Static catalog array the DB rows are merged with on load. */
  catalog: readonly TBase[];
  /** Maps each camelCase patch key to its DB column. Schema stays service-private. */
  columns: Record<keyof TPatch, string>;
  /** Snake_case column defaults for a freshly tracked entity. */
  insertDefaults: Record<string, unknown>;
  /** Own-table select columns. Extras join fragments are appended automatically. */
  select: string;
  /** Builds the tracked entity from a DB row and its catalog entry. */
  fromRow: (row: any, base: TBase) => TTracked;
  /** Optional game-specific reconstruction from joined tables (relics, cartridge prefs). */
  extras?: {
    selectFragment: string;
    mapRow: (row: any, tracked: TTracked) => TTracked;
  };
}

/**
 * A loaded roster (Roster Persistence in CONTEXT.md): live entities, and the
 * removed (soft-deleted) ones with their full build, kept so a re-add or an
 * Undo restores them without another fetch.
 */
/** A Load Cache copy, mapped, with when it was loaded (epoch ms). */
export interface CachedLoad<T> {
  data: T;
  at: number;
}

/**
 * One query's part in a combined load (`dashboardLoad`): what to ask the
 * `load_game_rows` RPC for, where its rows are cached, and how they map.
 * `key` and `map` are the ones the query's own load uses, so a combined
 * load and a single load of the same rows give the same result.
 */
export interface CombinedQuery<T> {
  query: QueryDescription;
  key: (userId: string) => string;
  map: (rows: any[]) => T;
}

export interface LoadedRoster<TTracked> {
  live: TTracked[];
  removed: TTracked[];
}

export function createRosterPersistence<
  TBase extends { id: string },
  TTracked,
  TPatch extends object,
>(config: RosterPersistenceConfig<TBase, TTracked, TPatch>) {
  // `deleted_at` splits live from removed rows; games never select it themselves.
  const ownSelect = `${config.select}, deleted_at`;
  const selectStatement = config.extras
    ? `${ownSelect}, ${config.extras.selectFragment}`
    : ownSelect;

  const enabled = () => DB_ENABLED && !!import.meta.env.VITE_SUPABASE_ANON_KEY;
  const keyFor = (userId: string) => cacheKey(userId, config.table, selectStatement);

  async function selectRows(userId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from(config.table)
      .select(selectStatement)
      .eq('profile_id', userId);

    if (error) {
      console.error('DB Load Failed:', error);
      throw error;
    }
    return (data ?? []) as any[];
  }

  function mapRows(rows: any[]): LoadedRoster<TTracked> {
    const roster: LoadedRoster<TTracked> = { live: [], removed: [] };
    for (const row of rows) {
      const base = config.catalog.find((entry) => entry.id === row[config.entityIdColumn]);
      if (!base) continue;
      const tracked = config.fromRow(row, base);
      const entity = config.extras ? config.extras.mapRow(row, tracked) : tracked;
      (row.deleted_at ? roster.removed : roster.live).push(entity);
    }
    return roster;
  }

  /**
   * Every row for the profile, live and removed, in one query: a removed row
   * keeps its children, so it is built exactly like a live one. Overlapping
   * loads share the request, and the raw rows are stored in the Load Cache.
   */
  async function load(userId: string): Promise<LoadedRoster<TTracked>> {
    if (!enabled()) return { live: [], removed: [] };
    return mapRows(await fetchShared(keyFor(userId), () => selectRows(userId)));
  }

  /**
   * The Load Cache copy, mapped exactly like a fresh load (so catalog changes
   * since it was stored apply), with the time it was loaded. Null when nothing
   * is cached or the copy cannot be mapped.
   */
  function readCached(userId: string): CachedLoad<LoadedRoster<TTracked>> | null {
    if (!enabled()) return null;
    const entry = readEntry(keyFor(userId));
    if (!entry) return null;
    try {
      return { data: mapRows(entry.rows), at: entry.at };
    } catch {
      return null;
    }
  }

  /** Refetches into the Load Cache only, after a write (never throws). */
  function refreshCache(userId: string): Promise<void> {
    if (!enabled()) return Promise.resolve();
    return refreshEntry(keyFor(userId), () => selectRows(userId));
  }

  /** Warms the Load Cache unless its copy is recent (never throws). */
  function prefetch(userId: string): Promise<void> {
    if (!enabled()) return Promise.resolve();
    return prefetchEntry(keyFor(userId), () => selectRows(userId));
  }

  // The user_profiles row the FK needs is provisioned by the on_auth_user_created
  // trigger (migration 20260911000005), so this is a single insert.
  async function insert(userId: string, entityId: string): Promise<string | null> {
    if (!DB_ENABLED) return null;
    const { data, error } = await supabase
      .from(config.table)
      .insert({
        profile_id: userId,
        [config.entityIdColumn]: entityId,
        ...config.insertDefaults,
      })
      .select('id')
      .single();
    if (error) {
      console.error('DB Insert Failed:', error);
      throw error;
    }
    return data?.id ?? null;
  }

  /** Soft delete: the row and its children stay, marked removed. */
  async function remove(dbId: string): Promise<void> {
    await setDeletedAt(dbId, new Date().toISOString(), 'DB Delete Failed:');
  }

  /** Clears a removal, so the row and its build are live again. */
  async function restore(dbId: string): Promise<void> {
    await setDeletedAt(dbId, null, 'DB Restore Failed:');
  }

  async function setDeletedAt(dbId: string, value: string | null, failure: string) {
    if (!DB_ENABLED) return;
    const { error } = await supabase
      .from(config.table)
      .update({ deleted_at: value })
      .eq('id', dbId);
    if (error) {
      console.error(failure, error);
      throw error;
    }
  }

  async function update(dbId: string, patch: TPatch): Promise<void> {
    if (!DB_ENABLED) return;
    const row: Record<string, unknown> = {};
    for (const key of Object.keys(patch) as (keyof TPatch)[]) {
      row[config.columns[key]] = patch[key];
    }
    const { error } = await supabase.from(config.table).update(row).eq('id', dbId);
    if (error) {
      console.error('DB Update Failed:', error);
      throw error;
    }
  }

  /** This query's part in a combined load (same key and mapping as `load`). */
  const combined: CombinedQuery<LoadedRoster<TTracked>> = {
    query: describeSelect(config.table, selectStatement),
    key: keyFor,
    map: mapRows,
  };

  return { load, readCached, refreshCache, prefetch, combined, insert, remove, restore, update };
}

/**
 * Config for one game's party persistence. Everything that varies between
 * games is data here; the CRUD behaviour lives in the factory below.
 */
export interface PartyPersistenceConfig<TParty, TMember> {
  /** Parties table, e.g. 'hsr_parties'. */
  partiesTable: string;
  /** Party-members table, e.g. 'hsr_party_members'. */
  membersTable: string;
  /** Name applied when a party is saved without one. */
  defaultName: string;
  /** Builds the camelCase member from a member DB row. */
  memberFromRow: (row: any) => TMember;
  /** Maps a member to its DB columns; `party_id` is added by the factory. */
  memberToRow: (member: TMember) => Record<string, unknown>;
  /** Extra party columns beyond id/profile_id/name/notes/created_at, e.g. 'tier, is_favorited'. */
  extraSelect?: string;
  /** Maps the extra columns onto the party on load. */
  extraFromRow?: (row: any) => Partial<TParty>;
  /** Maps extra party fields to their DB columns for insert and update. */
  extraToRow?: (party: Partial<TParty>) => Record<string, unknown>;
}

/**
 * Error semantics are deliberately asymmetric: `loadParties` throws (the shared
 * party hook catches), but `saveParty` never rejects — nothing in the save call
 * chain catches, so a rejection would surface unhandled. It resolves to a
 * `PartySaveResult` whose `partyId` is null when the save failed. The save is
 * one atomic `save_party` RPC (migration 20260911000004): party insert/update,
 * member delete, and member reinsert commit or roll back together, so a
 * non-null id means the members persisted too.
 */
export function createPartyPersistence<
  TParty extends { id: string; name: string; notes: string | null },
  TMember,
>(config: PartyPersistenceConfig<TParty, TMember>) {
  const selectStatement = `id, profile_id, name, notes, created_at${
    config.extraSelect ? `, ${config.extraSelect}` : ''
  }, ${config.membersTable} ( * )`;

  const keyFor = (userId: string) => cacheKey(userId, config.partiesTable, selectStatement);

  async function selectRows(userId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from(config.partiesTable)
      .select(selectStatement)
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Party Load Failed:', error);
      throw error;
    }
    return (data ?? []) as any[];
  }

  function mapRows(rows: any[]): TParty[] {
    return rows.map((row: any) => ({
      id: row.id,
      profileId: row.profile_id,
      name: row.name,
      notes: row.notes,
      createdAt: row.created_at,
      ...(config.extraFromRow ? config.extraFromRow(row) : {}),
      members: [...(row[config.membersTable] ?? [])]
        .sort((a: any, b: any) => a.slot_index - b.slot_index)
        .map(config.memberFromRow),
    })) as unknown as TParty[];
  }

  /** Overlapping loads share the request; the raw rows go to the Load Cache. */
  async function loadParties(userId: string): Promise<TParty[]> {
    if (!DB_ENABLED) return [];
    return mapRows(await fetchShared(keyFor(userId), () => selectRows(userId)));
  }

  /** The Load Cache copy, mapped like a fresh load. Null when absent or unmappable. */
  function readCachedParties(userId: string): CachedLoad<TParty[]> | null {
    if (!DB_ENABLED) return null;
    const entry = readEntry(keyFor(userId));
    if (!entry) return null;
    try {
      return { data: mapRows(entry.rows), at: entry.at };
    } catch {
      return null;
    }
  }

  /** Refetches into the Load Cache only, after a write (never throws). */
  function refreshPartiesCache(userId: string): Promise<void> {
    if (!DB_ENABLED) return Promise.resolve();
    return refreshEntry(keyFor(userId), () => selectRows(userId));
  }

  /** Warms the Load Cache unless its copy is recent (never throws). */
  function prefetchParties(userId: string): Promise<void> {
    if (!DB_ENABLED) return Promise.resolve();
    return prefetchEntry(keyFor(userId), () => selectRows(userId));
  }

  async function saveParty(
    userId: string,
    party: Partial<TParty> & { members: TMember[] },
  ): Promise<PartySaveResult> {
    if (!DB_ENABLED) return { partyId: null };

    const partyRow = {
      name: party.name || config.defaultName,
      notes: party.notes ?? null,
      ...(config.extraToRow ? config.extraToRow(party) : {}),
    };

    const { data, error } = await supabase.rpc('save_party', {
      p_parties_table: config.partiesTable,
      p_members_table: config.membersTable,
      p_profile_id: userId,
      p_party_id: party.id ?? null,
      p_party_row: partyRow,
      p_members: party.members.map(config.memberToRow),
    });
    if (error || !data) {
      console.error('Party Save Failed:', error);
      return { partyId: null };
    }
    return { partyId: data as string };
  }

  async function deleteParty(partyId: string): Promise<boolean> {
    if (!DB_ENABLED) return false;
    const { error } = await supabase.from(config.partiesTable).delete().eq('id', partyId);
    if (error) {
      console.error('Party Delete Failed:', error);
      return false;
    }
    return true;
  }

  async function toggleFavoriteParty(partyId: string, value: boolean): Promise<boolean> {
    if (!DB_ENABLED) return false;
    const { error } = await supabase
      .from(config.partiesTable)
      .update({ is_favorited: value })
      .eq('id', partyId);
    if (error) {
      console.error('Party Favorite Toggle Failed:', error);
      return false;
    }
    return true;
  }

  /** This query's part in a combined load (same key, order and mapping as `loadParties`). */
  const combined: CombinedQuery<TParty[]> = {
    query: { ...describeSelect(config.partiesTable, selectStatement), order_desc: 'created_at' },
    key: keyFor,
    map: mapRows,
  };

  return {
    loadParties,
    readCachedParties,
    refreshPartiesCache,
    prefetchParties,
    combined,
    saveParty,
    deleteParty,
    toggleFavoriteParty,
  };
}

/**
 * Replaces a variable-length set of preference rows: delete existing rows by FK,
 * optionally update the parent row, then insert the new ordered rows.
 *
 * One round trip, atomic: the steps run inside the `replace_preference_rows`
 * plpgsql function (migration 20260911000002), so they commit or roll back
 * together and RLS still applies (SECURITY INVOKER). Empty insert sets are
 * dropped client-side so the payload only carries work. This helper is
 * intentionally the only implementation of the pattern.
 */
export async function savePreferenceRows(opts: {
  dbId: string;
  deleteFrom: { table: string; fkColumn: string }[];
  parentUpdate?: { table: string; row: Record<string, unknown> };
  inserts: { table: string; rows: Record<string, unknown>[] }[];
}): Promise<void> {
  if (!DB_ENABLED) return;

  const { error } = await supabase.rpc('replace_preference_rows', {
    p_parent_id: opts.dbId,
    p_delete_from: opts.deleteFrom.map((t) => ({ table: t.table, fk_column: t.fkColumn })),
    p_parent_update: opts.parentUpdate ?? null,
    p_inserts: opts.inserts.filter((set) => set.rows.length > 0),
  });
  if (error) {
    console.error('Preference Rows Save Failed:', error);
    throw error;
  }
}

/**
 * Upserts one equipped-slot row (relic, disc) and replaces its substat rows.
 *
 * One round trip, atomic: runs inside the `upsert_equipment_slot` plpgsql
 * function (migration 20260911000003) — upsert on the slot's unique key,
 * delete the old substat rows, insert the new ones with the slot id filled in.
 * SECURITY INVOKER keeps RLS in force. This helper is intentionally the only
 * client-side implementation of the pattern; game services pass their table
 * and column names as config.
 */
export async function upsertEquipmentSlot(opts: {
  table: string;
  row: Record<string, unknown>;
  conflictColumns: string[];
  substats: { table: string; fkColumn: string; rows: Record<string, unknown>[] };
}): Promise<void> {
  if (!DB_ENABLED) return;

  const { error } = await supabase.rpc('upsert_equipment_slot', {
    p_table: opts.table,
    p_row: opts.row,
    p_conflict_columns: opts.conflictColumns,
    p_substat_table: opts.substats.table,
    p_substat_fk: opts.substats.fkColumn,
    p_substats: opts.substats.rows,
  });
  if (error) {
    console.error('Equipment Slot Save Failed:', error);
    throw error;
  }
}

/**
 * The chain↔rows codec for preference chains — intentionally the only
 * implementation of chain serialization/reconstruction, living beside
 * `savePreferenceRows` so the whole Preference Rows pattern has one home.
 * All preference tables share the column vocabulary `stat` / `operator_to_next`
 * / `order_index`. Non-chain scalars (parent-column updates, single-row set
 * categories) are per-game glue and stay outside the codec.
 */

/** Reconstruct an ordered chain from DB rows: sort by `order_index`, map columns. */
export function rowsToChain(raw: any[]): StatPreference[] {
  return [...raw]
    .sort((a: any, b: any) => a.order_index - b.order_index)
    .map((p: any) => ({
      stat: p.stat,
      operator: p.operator_to_next,
      orderIndex: p.order_index,
    }));
}

/**
 * Serialize a chain to insert rows. `order_index` is re-derived from array
 * position (`0..n-1`) — never taken from the entries' stored `orderIndex`,
 * which the shared chain editor lets go stale (gaps/duplicates after
 * mid-chain deletes). Array order is the order the user saw.
 */
export function chainToRows(
  chain: StatPreference[],
  opts: { dbId: string; fkColumn: string; extra?: Record<string, unknown> },
): Record<string, unknown>[] {
  return chain.map((pref, idx) => ({
    [opts.fkColumn]: opts.dbId,
    ...opts.extra,
    stat: pref.stat,
    operator_to_next: pref.operator,
    order_index: idx,
  }));
}
