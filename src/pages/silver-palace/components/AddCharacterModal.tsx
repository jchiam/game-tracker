import type { SpCharacter } from '@/data/silver-palace/characters';
import type { SpTrackedCharacter } from '@/types';
import { AddEntityModal } from '@/components/AddEntityModal';
import { getSpCharacterAvatarUrl } from '@/lib/imagekit';
import {
  getAttributeBadge,
  getIdentityBadge,
  getRarityBadge,
} from '@/pages/silver-palace/components/characterBadges';

interface AddCharacterModalProps {
  availableCharacters: SpCharacter[];
  trackedCharacters: SpTrackedCharacter[];
  onAddCharacter: (character: SpCharacter) => void;
  onClose: () => void;
}

export function AddCharacterModal({
  availableCharacters,
  trackedCharacters,
  onAddCharacter,
  onClose,
}: AddCharacterModalProps) {
  return (
    <AddEntityModal
      title="Add Character"
      entityNoun="characters"
      available={availableCharacters}
      tracked={trackedCharacters}
      searchKeys={['name', 'attribute', 'identity']}
      resolveImage={getSpCharacterAvatarUrl}
      getBadges={(character) => {
        const rarity = getRarityBadge(character.rarity);
        const attribute = getAttributeBadge(character.attribute);
        const identity = getIdentityBadge(character.identity);
        return [
          { label: rarity.label, variant: 'sp-rarity', modifier: rarity.modifier },
          { label: attribute.label, variant: 'sp-attribute', modifier: attribute.modifier },
          { label: identity.label, variant: 'sp-identity', modifier: identity.modifier },
        ];
      }}
      onAdd={onAddCharacter}
      onClose={onClose}
    />
  );
}
