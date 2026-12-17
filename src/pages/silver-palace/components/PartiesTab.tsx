import { useMemo } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Party, PartyMember, PartySaveResult, SpTrackedCharacter } from '@/types';
import type { SpCharacter } from '@/data/silver-palace/characters';
import { getMugshotUrl, getSpCharacterAvatarUrl } from '@/lib/imagekit';
import { PartiesView, type PartyViewConfig } from '@/components/parties/PartiesView';
import { getAttributeBadge } from '@/pages/silver-palace/components/characterBadges';
import { resolveCharacterImage } from '@/pages/silver-palace/components/characterImage';
import '@/pages/silver-palace/components/PartiesTab.css';

interface PartiesTabProps {
  parties: Party[];
  availableCharacters: SpCharacter[];
  /** The tracked roster, read only for each member's chosen Avatar Variant. */
  trackedCharacters: SpTrackedCharacter[];
  onSaveParty: (party: Partial<Party> & { members: PartyMember[] }) => Promise<PartySaveResult>;
  onDeleteParty: (id: string) => Promise<boolean>;
  onToggleFavorite: (partyId: string, value: boolean) => void;
  session: Session | null;
  isInitialLoad?: boolean;
  isLoadError?: boolean;
  onRetry?: () => void;
}

export function PartiesTab({
  parties,
  availableCharacters,
  trackedCharacters,
  onSaveParty,
  onDeleteParty,
  onToggleFavorite,
  session,
  isInitialLoad,
  isLoadError,
  onRetry,
}: PartiesTabProps) {
  // Silver Palace teams field four characters, the shared default, so the
  // config declares no `slots`. It is built per roster because the portrait of
  // a member follows the Avatar Variant chosen on their roster card; a member
  // who is not tracked shows the default portrait (the first variant, if any).
  const config = useMemo<PartyViewConfig<SpCharacter>>(() => {
    const variantById = new Map(trackedCharacters.map((c) => [c.id, c.avatarVariant]));
    const portrait = (character: SpCharacter) =>
      resolveCharacterImage(character, variantById.get(character.id) ?? null);
    return {
      nouns: {
        party: 'Party',
        partiesLower: 'parties',
        entity: 'character',
        header: 'Your Parties',
        namePlaceholder: 'e.g. Boss Clear Team',
        searchPlaceholder: 'Search character...',
      },
      searchKeys: ['name', 'attribute', 'identity'],
      resolveSlotImage: (character) => getMugshotUrl(portrait(character)),
      resolveListImage: (character) => getSpCharacterAvatarUrl(portrait(character)),
      slotAccentClass: (character) =>
        `sp-attribute-${getAttributeBadge(character.attribute).modifier}`,
      supportsTier: true,
      supportsFavorite: true,
    };
  }, [trackedCharacters]);

  return (
    <PartiesView
      config={config}
      parties={parties}
      entities={availableCharacters}
      onSaveParty={onSaveParty}
      onDeleteParty={onDeleteParty}
      onToggleFavorite={onToggleFavorite}
      session={session}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={onRetry}
    />
  );
}
