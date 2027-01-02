import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddCharacterModal } from '@/pages/silver-palace/components/AddCharacterModal';
import type { SpCharacter } from '@/data/silver-palace/characters';
import type { SpTrackedCharacter } from '@/types';

// Config-wiring tests only — picker behaviour (search, exclusion, keyboard
// handling) is covered by the shared AddEntityModal tests.

const sample: SpCharacter[] = [
  {
    id: 'rex',
    name: 'Rex',
    rarity: 5,
    attribute: 'Fulmen',
    identity: 'Hero',
    combatStyle: 'Duelist',
    imageUrl: '/assets/silver-palace/characters/rex.webp',
    variants: null,
  },
  {
    id: 'mira',
    name: 'Mira',
    rarity: 4,
    attribute: 'Glacies',
    identity: 'Witness',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/mira.webp',
    variants: null,
  },
  {
    id: 'nyx',
    name: 'Nyx',
    rarity: 4,
    attribute: 'Umbra',
    identity: 'Oracle',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/nyx.webp',
    variants: null,
  },
];

describe('AddCharacterModal', () => {
  const defaultProps = {
    availableCharacters: sample,
    trackedCharacters: [] as SpTrackedCharacter[],
    onAddCharacter: vi.fn(),
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the Add Character title and lists characters', () => {
    render(<AddCharacterModal {...defaultProps} />);
    expect(screen.getByText('Add Character')).toBeInTheDocument();
    expect(screen.getByText('Rex')).toBeInTheDocument();
    expect(screen.getByText('Mira')).toBeInTheDocument();
  });

  it('renders rarity, Attribute, and Identity badges with the sp variants', () => {
    render(<AddCharacterModal {...defaultProps} />);
    expect(screen.getByText('5★').className).toBe('game-badge sp-rarity-badge sp-rarity-5');
    expect(screen.getByText('Fulmen').className).toBe(
      'game-badge sp-attribute-badge sp-attribute-fulmen',
    );
    expect(screen.getByText('Witness').className).toBe(
      'game-badge sp-identity-badge sp-identity-witness',
    );
  });

  it('renders unknown taxonomy values verbatim with the neutral class', () => {
    render(<AddCharacterModal {...defaultProps} />);
    expect(screen.getByText('Umbra').className).toBe(
      'game-badge sp-attribute-badge sp-attribute-unknown',
    );
    expect(screen.getByText('Oracle').className).toBe(
      'game-badge sp-identity-badge sp-identity-unknown',
    );
  });

  it('matches the Attribute and Identity search keys', async () => {
    const user = userEvent.setup();
    render(<AddCharacterModal {...defaultProps} />);
    await user.type(screen.getByRole('textbox'), 'Witness');
    expect(screen.getByText('Mira')).toBeInTheDocument();
    expect(screen.queryByText('Rex')).not.toBeInTheDocument();
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Fulmen');
    expect(screen.getByText('Rex')).toBeInTheDocument();
    expect(screen.queryByText('Mira')).not.toBeInTheDocument();
  });

  it('does not search the Combat Style', async () => {
    const user = userEvent.setup();
    render(<AddCharacterModal {...defaultProps} />);
    await user.type(screen.getByRole('textbox'), 'Duelist');
    expect(screen.queryByText('Rex')).not.toBeInTheDocument();
  });

  it('excludes tracked characters by id and reports the picked one', async () => {
    const user = userEvent.setup();
    const tracked: SpTrackedCharacter[] = [
      {
        ...sample[0],
        dbId: 'db-1',
        isFavorited: false,
        level: 1,
        psyche: 0,
        methodProgress: 0,
        avatarVariant: null,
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
      },
    ];
    render(<AddCharacterModal {...defaultProps} trackedCharacters={tracked} />);
    expect(screen.queryByText('Rex')).not.toBeInTheDocument();
    await user.click(screen.getByText('Mira'));
    expect(defaultProps.onAddCharacter).toHaveBeenCalledWith(sample[1]);
  });
});
