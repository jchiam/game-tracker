import type { Party, PartyMember } from '@/types';
import { createPartyPersistence } from '@/services/rosterPersistence';

const persistence = createPartyPersistence<Party, PartyMember>({
  partiesTable: 'czn_parties',
  membersTable: 'czn_party_members',
  defaultName: 'New Party',
  memberFromRow: (row) => ({ entityId: row.combatant_id, slotIndex: row.slot_index }),
  memberToRow: (member) => ({ combatant_id: member.entityId, slot_index: member.slotIndex }),
  extraSelect: 'tier, is_favorited',
  extraFromRow: (row) => ({ tier: row.tier, isFavorited: !!row.is_favorited }),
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
