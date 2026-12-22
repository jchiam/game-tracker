import type { Party, PartyMember } from '@/types';
import { createPartyPersistence } from '@/services/rosterPersistence';

const persistence = createPartyPersistence<Party, PartyMember>({
  partiesTable: 'hsr_parties',
  membersTable: 'hsr_party_members',
  defaultName: 'New Party',
  memberFromRow: (row) => ({ entityId: row.character_id, slotIndex: row.slot_index }),
  memberToRow: (member) => ({ character_id: member.entityId, slot_index: member.slotIndex }),
  extraSelect: 'tier, is_favorited',
  extraFromRow: (row) => ({ tier: row.tier, isFavorited: !!row.is_favorited }),
  // is_favorited deliberately absent: the editor payload never carries it, so
  // writing it here would reset a favorited party on every edit. Favorite
  // writes go through toggleFavoriteParty only (same pattern as N2E).
  extraToRow: (party) => ({ tier: party.tier ?? null }),
});

export const loadParties = persistence.loadParties;
export const readCachedParties = persistence.readCachedParties;
export const refreshPartiesCache = persistence.refreshPartiesCache;
export const prefetchParties = persistence.prefetchParties;
export const partiesQuery = persistence.combined;
export const saveParty = persistence.saveParty;
export const deleteParty = persistence.deleteParty;
export const toggleFavoriteParty = persistence.toggleFavoriteParty;
