import { type Session } from '@supabase/supabase-js';
import type { Party, PartyMember } from '@/types';
import {
  loadParties,
  readCachedParties,
  refreshPartiesCache,
  saveParty as apiSaveParty,
  deleteParty as apiDeleteParty,
  toggleFavoriteParty as apiToggleFavorite,
} from '@/services/neverness-to-everness/partyService';
import { useParties as usePartiesBase, makeFavoriteToggle } from '@/hooks/useParties';

export function useParties(session: Session | null, isAuthLoading = false) {
  const {
    parties,
    setParties,
    partiesRef,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    writeGuard,
    saveParty,
    deleteParty,
    refreshParties,
  } = usePartiesBase<Party, PartyMember>(
    session,
    {
      loadParties,
      readCached: readCachedParties,
      refreshCache: refreshPartiesCache,
      saveParty: apiSaveParty,
      deleteParty: apiDeleteParty,
      nouns: { party: 'lineup', parties: 'lineups' },
    },
    isAuthLoading,
  );

  const toggleFavoriteParty = makeFavoriteToggle(
    setParties,
    partiesRef,
    apiToggleFavorite,
    writeGuard,
  );

  return {
    parties,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    saveParty,
    deleteParty,
    toggleFavoriteParty,
    refreshParties,
  };
}
