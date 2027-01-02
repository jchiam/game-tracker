import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { PartiesTab } from '@/pages/silver-palace/components/PartiesTab';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { Party, SpTrackedCharacter } from '@/types';
import type { SpCharacter } from '@/data/silver-palace/characters';

// Config-wiring tests only — the shared view behaviour (slot editing, sorting,
// modal flows, auth gating) is covered by src/components/parties/PartiesView.test.tsx.

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: vi.fn((url: string) => `mug:${url}`),
  getSpCharacterAvatarUrl: vi.fn((url: string) => `avatar:${url}`),
}));

const detective: SpCharacter = {
  id: 'detective',
  name: 'Detective',
  rarity: 5,
  attribute: 'Gravitas',
  identity: 'Hero',
  combatStyle: null,
  imageUrl: '/assets/silver-palace/characters/detective.webp',
  variants: [
    {
      id: 'male',
      label: 'Male',
      imageUrl: '/assets/silver-palace/characters/detective--male.webp',
    },
    {
      id: 'female',
      label: 'Female',
      imageUrl: '/assets/silver-palace/characters/detective--female.webp',
    },
  ],
};

const rex: SpCharacter = {
  id: 'rex',
  name: 'Rex',
  rarity: 5,
  attribute: 'Fulmen',
  identity: 'Hero',
  combatStyle: null,
  imageUrl: '/assets/silver-palace/characters/rex.webp',
  variants: null,
};

const nyx: SpCharacter = {
  id: 'nyx',
  name: 'Nyx',
  rarity: 4,
  attribute: 'Umbra',
  identity: 'Witness',
  combatStyle: null,
  imageUrl: '/assets/silver-palace/characters/nyx.webp',
  variants: null,
};

const track = (character: SpCharacter, avatarVariant: string | null): SpTrackedCharacter => ({
  ...character,
  dbId: `db-${character.id}`,
  isFavorited: false,
  level: 1,
  psyche: 0,
  methodProgress: 0,
  avatarVariant,
  motiveId: null,
  motiveLevel: 1,
  motiveRank: 1,
  motivePreferences: [],
  implementHead: null,
  implementNeck: null,
  implementSecondary: null,
  implementAccessory: null,
  implementSetPreferences: [],
  implementComments: '',
});

const party: Party = {
  id: 'party-1',
  profileId: 'user-1',
  name: 'Case Closed',
  notes: null,
  tier: 'S',
  isFavorited: false,
  members: [
    { entityId: 'detective', slotIndex: 0 },
    { entityId: 'rex', slotIndex: 1 },
    { entityId: 'nyx', slotIndex: 2 },
  ],
  createdAt: '2026-01-01T00:00:00Z',
};

const defaultProps = {
  parties: [party],
  availableCharacters: [detective, rex, nyx],
  trackedCharacters: [track(detective, 'female'), track(rex, null)],
  onSaveParty: vi.fn().mockResolvedValue({ partyId: 'party-1' }),
  onDeleteParty: vi.fn().mockResolvedValue(true),
  onToggleFavorite: vi.fn(),
  session: createMockSession(),
};

const slotSrc = (name: string) => screen.getByAltText(name).getAttribute('src');

describe('PartiesTab (Silver Palace config wiring)', () => {
  it('uses the Party noun with the tier selector enabled', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    expect(screen.getByText('Your Parties')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create New Party' }));
    expect(screen.getByPlaceholderText(/boss clear/i)).toBeInTheDocument();
    expect(screen.getByText('Tier')).toBeInTheDocument();
  });

  it('renders exactly four member slots and no companion panel in the editor', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create New Party' }));
    expect(document.querySelectorAll('.team-slots .builder-slot')).toHaveLength(4);
    expect(document.querySelector('.party-editor .companion-panel')).toBeNull();
  });

  it('renders four slots on the party card, the unfilled one empty', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    expect(document.querySelectorAll('.party-card .slot-avatar')).toHaveLength(4);
    expect(document.querySelectorAll('.party-card .slot-avatar.empty')).toHaveLength(1);
  });

  it('renders the tier banner and favorite toggle', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    expect(screen.getByText('S')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Favourite'));
    expect(defaultProps.onToggleFavorite).toHaveBeenCalledWith('party-1', true);
  });

  it('shows the chosen Avatar Variant portrait in a slot', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    expect(slotSrc('Detective')).toBe(
      'mug:/assets/silver-palace/characters/detective--female.webp',
    );
  });

  it('shows the catalog portrait for a tracked member with no variant chosen', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    expect(slotSrc('Rex')).toBe('mug:/assets/silver-palace/characters/rex.webp');
  });

  it('shows the default portrait for a member who is not in the roster', () => {
    renderWithProviders(<PartiesTab {...defaultProps} trackedCharacters={[]} />);
    expect(slotSrc('Detective')).toBe('mug:/assets/silver-palace/characters/detective--male.webp');
    expect(slotSrc('Nyx')).toBe('mug:/assets/silver-palace/characters/nyx.webp');
  });

  it('shows the first variant portrait for a stale variant id', () => {
    renderWithProviders(
      <PartiesTab {...defaultProps} trackedCharacters={[track(detective, 'hugin')]} />,
    );
    expect(slotSrc('Detective')).toBe('mug:/assets/silver-palace/characters/detective--male.webp');
  });

  it('resolves picker list images through getSpCharacterAvatarUrl with the chosen variant', () => {
    renderWithProviders(<PartiesTab {...defaultProps} parties={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create New Party' }));
    fireEvent.click(document.querySelectorAll('.builder-slot')[0]);
    expect(screen.getByPlaceholderText('Search character...')).toBeInTheDocument();
    const srcs = Array.from(document.querySelectorAll('.picker-item img')).map((img) =>
      img.getAttribute('src'),
    );
    expect(srcs).toContain('avatar:/assets/silver-palace/characters/detective--female.webp');
    expect(srcs).toContain('avatar:/assets/silver-palace/characters/rex.webp');
  });

  it('applies the sp attribute slot accent, neutral for an unknown Attribute', () => {
    renderWithProviders(<PartiesTab {...defaultProps} />);
    const accent = (name: string) => screen.getByAltText(name).closest('.slot-avatar')?.className;
    expect(accent('Detective')).toBe('slot-avatar sp-attribute-gravitas');
    expect(accent('Rex')).toBe('slot-avatar sp-attribute-fulmen');
    expect(accent('Nyx')).toBe('slot-avatar sp-attribute-unknown');
  });
});
