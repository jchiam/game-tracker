import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CartridgeEditorModal } from '@/pages/neverness-to-everness/components/CartridgeEditorModal';
import { ALL_CARTRIDGES } from '@/data/neverness-to-everness/cartridges';
import type { N2ETrackedCharacter } from '@/types';

const firstCartridge = ALL_CARTRIDGES[0]; // S rarity

function makeChar(overrides: Partial<N2ETrackedCharacter> = {}): N2ETrackedCharacter {
  return {
    id: 'char-1',
    sourceId: 'char-1',
    name: 'Baicang',
    rarity: 'S',
    esperType: 'Incantation',
    arcType: 'Burst',
    roles: ['DPS'],
    imageUrl: '/baicang.webp',
    isFavorited: false,
    level: 60,
    modulesConfigured: false,
    abilitiesMaxed: false,
    awakening: [false, false, false, false, false, false],
    arcId: null,
    arcLevel: 1,
    arcTier: 1,
    arcPreferences: [],
    cartridgeId: null,
    cartridgeRarity: null,
    cartridgeLevel: 0,
    cartridgeMainStat: null,
    cartridgeSubStats: [],
    cartridgePreferences: { cartridgeId: null, mainStats: [], subStats: [], comments: '' },
    ...overrides,
  };
}

const defaultProps = {
  onSaveCartridge: vi.fn(),
  onSavePreferences: vi.fn(),
  onClose: vi.fn(),
};

describe('CartridgeEditorModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders modal with character name in title', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    expect(screen.getByText(/edit cartridge - baicang/i)).toBeInTheDocument();
  });

  it('shows equip tab by default', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    expect(screen.getByText('Equip Cartridge')).toBeInTheDocument();
    expect(screen.getByText('Cartridge', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText('Rarity', { selector: 'label' })).toBeInTheDocument();
  });

  it('switches to preferences tab when clicked', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    fireEvent.click(screen.getByText('Build Preferences'));
    expect(screen.getByText('Main Stat Priority')).toBeInTheDocument();
    expect(screen.getByText('Sub Stat Priority')).toBeInTheDocument();
  });

  // --- Equip tab ---

  it('does not call onSaveCartridge when name selected but no rarity yet', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar()}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    const select = document.querySelector('select[name="cartridge-name"]') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: firstCartridge.name } });
    // Name is staged in local state; no save until rarity is also chosen
    expect(onSaveCartridge).not.toHaveBeenCalled();
  });

  it('calls onSaveCartridge with cartridgeId when name then rarity chosen', () => {
    const onSaveCartridge = vi.fn();
    // Pre-select the name by giving character the name already (simulate selecting S rarity)
    const char = makeChar({ cartridgeId: firstCartridge.id });
    render(
      <CartridgeEditorModal character={char} {...defaultProps} onSaveCartridge={onSaveCartridge} />,
    );
    const rarityBtns = document.querySelectorAll('.rarity-btn-row .toggle-btn');
    // Click S rarity button
    const sBtn = Array.from(rarityBtns).find((b) => b.textContent === 'S') as HTMLButtonElement;
    fireEvent.click(sBtn);
    expect(onSaveCartridge).toHaveBeenCalledWith({
      cartridgeId: firstCartridge.id,
      cartridgeRarity: 'S',
    });
  });

  it('calls onSaveCartridge when main stat is changed', () => {
    const onSaveCartridge = vi.fn();
    // Stat controls are gated until a cartridge is equipped.
    render(
      <CartridgeEditorModal
        character={makeChar({ cartridgeId: firstCartridge.id, cartridgeRarity: 'S' })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    const select = document.querySelector(
      'select[name="cartridge-main-stat"]',
    ) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'ATK%' } });
    // Main-stat change saves only the main stat — N2E never prunes substats.
    expect(onSaveCartridge).toHaveBeenCalledWith({ cartridgeMainStat: 'ATK%' });
  });

  it('calls onSaveCartridge when level slider changes', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar({ cartridgeId: firstCartridge.id, cartridgeRarity: 'S' })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    const slider = document.querySelector('input[name="cartridge-level"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '15' } });
    expect(onSaveCartridge).toHaveBeenCalledWith({ cartridgeLevel: 15 });
  });

  it('calls onSaveCartridge with null values when un-equip is clicked', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'ATK%',
        })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    fireEvent.click(screen.getByText('Un-equip Cartridge'));
    expect(onSaveCartridge).toHaveBeenCalledWith({
      cartridgeId: null,
      cartridgeRarity: null,
      cartridgeLevel: 0,
      cartridgeMainStat: null,
      cartridgeSubStats: [],
    });
  });

  it('calls onClose when Done button is clicked', () => {
    const onClose = vi.fn();
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} onClose={onClose} />);
    fireEvent.click(screen.getByText('Done'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows add sub stat button and adds a sub stat when clicked', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'CRIT Rate',
        })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    fireEvent.click(screen.getByText('+ Add Sub Stat'));
    // First sub stat default = first in CARTRIDGE_SUB_STATS
    expect(onSaveCartridge).toHaveBeenCalledWith({
      cartridgeSubStats: expect.arrayContaining([expect.any(String)]),
    });
    const call = onSaveCartridge.mock.calls[0];
    expect(call[0].cartridgeSubStats).toHaveLength(1);
  });

  it('removes a sub stat when remove button is clicked', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'CRIT Rate',
          cartridgeSubStats: ['ATK', 'HP'],
        })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    const removeButtons = screen.getAllByText('✕');
    const substatRemoveBtn = removeButtons.find((btn) => btn.classList.contains('remove-substat'))!;
    fireEvent.click(substatRemoveBtn);
    expect(onSaveCartridge).toHaveBeenCalledWith({ cartridgeSubStats: ['HP'] });
  });

  it('hides add sub stat button when 4 subs are equipped', () => {
    render(
      <CartridgeEditorModal
        character={makeChar({ cartridgeSubStats: ['ATK', 'HP', 'DEF', 'CRIT Rate'] })}
        {...defaultProps}
      />,
    );
    expect(screen.queryByText('+ Add Sub Stat')).not.toBeInTheDocument();
  });

  // --- Preferences tab ---

  it('adds a main stat preference when + Add Priority is clicked', () => {
    const onSavePreferences = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar()}
        {...defaultProps}
        onSavePreferences={onSavePreferences}
      />,
    );
    fireEvent.click(screen.getByText('Build Preferences'));
    const addButtons = screen.getAllByText('+ Add Priority');
    fireEvent.click(addButtons[0]);
    expect(onSavePreferences).toHaveBeenCalledWith(
      expect.objectContaining({
        mainStats: [expect.objectContaining({ operator: null, orderIndex: 0 })],
      }),
    );
  });

  it('removes a main stat preference', () => {
    const onSavePreferences = vi.fn();
    const char = makeChar({
      cartridgePreferences: {
        cartridgeId: null,
        mainStats: [{ stat: 'ATK%', operator: null, orderIndex: 0 }],
        subStats: [],
        comments: '',
      },
    });
    render(
      <CartridgeEditorModal
        character={char}
        {...defaultProps}
        onSavePreferences={onSavePreferences}
      />,
    );
    fireEvent.click(screen.getByText('Build Preferences'));
    const removeBtns = document.querySelectorAll('.remove-pref-btn');
    fireEvent.click(removeBtns[0]);
    expect(onSavePreferences).toHaveBeenCalledWith(expect.objectContaining({ mainStats: [] }));
  });

  it('updates build comments via textarea', () => {
    const onSavePreferences = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar()}
        {...defaultProps}
        onSavePreferences={onSavePreferences}
      />,
    );
    fireEvent.click(screen.getByText('Build Preferences'));
    fireEvent.change(screen.getByPlaceholderText(/additional notes/i), {
      target: { value: 'Focus on crit' },
    });
    expect(onSavePreferences).toHaveBeenCalledWith(
      expect.objectContaining({ comments: 'Focus on crit' }),
    );
  });

  it('sets operator to ">" when adding second main stat pref', () => {
    const onSavePreferences = vi.fn();
    const char = makeChar({
      cartridgePreferences: {
        cartridgeId: null,
        mainStats: [{ stat: 'ATK%', operator: null, orderIndex: 0 }],
        subStats: [],
        comments: '',
      },
    });
    render(
      <CartridgeEditorModal
        character={char}
        {...defaultProps}
        onSavePreferences={onSavePreferences}
      />,
    );
    fireEvent.click(screen.getByText('Build Preferences'));
    const addButtons = screen.getAllByText('+ Add Priority');
    fireEvent.click(addButtons[0]);
    expect(onSavePreferences).toHaveBeenCalledWith(
      expect.objectContaining({
        mainStats: expect.arrayContaining([
          expect.objectContaining({ stat: 'ATK%', operator: '>', orderIndex: 0 }),
        ]),
      }),
    );
  });

  it('un-equip button is hidden on preferences tab', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    fireEvent.click(screen.getByText('Build Preferences'));
    expect(screen.queryByText('Un-equip Cartridge')).not.toBeInTheDocument();
  });

  it('equip tab button has active class by default', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    const equip = screen.getByText('Equip Cartridge');
    const prefs = screen.getByText('Build Preferences');
    expect(equip).toHaveClass('active');
    expect(prefs).not.toHaveClass('active');
  });

  it('shows target cartridge name picker in preferences tab', () => {
    render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    fireEvent.click(screen.getByText('Build Preferences'));
    const prefSelect = document.querySelector(
      'select[name="pref-cartridge-name"]',
    ) as HTMLSelectElement;
    expect(prefSelect).toBeInTheDocument();
  });

  it('calls onSavePreferences with S-rarity cartridgeId when pref name is selected', () => {
    const onSavePreferences = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar()}
        {...defaultProps}
        onSavePreferences={onSavePreferences}
      />,
    );
    fireEvent.click(screen.getByText('Build Preferences'));
    const prefSelect = document.querySelector(
      'select[name="pref-cartridge-name"]',
    ) as HTMLSelectElement;
    fireEvent.change(prefSelect, { target: { value: firstCartridge.name } });
    // Always resolves to S rarity
    const expectedId = ALL_CARTRIDGES.find(
      (c) => c.name === firstCartridge.name && c.rarity === 'S',
    )?.id;
    expect(onSavePreferences).toHaveBeenCalledWith(
      expect.objectContaining({ cartridgeId: expectedId }),
    );
  });

  // --- Equip tab: set-gating ---

  it('gates main stat / level / substats until a cartridge is selected', () => {
    const { container } = render(<CartridgeEditorModal character={makeChar()} {...defaultProps} />);
    const mainSelect = container.querySelector<HTMLSelectElement>(
      'select[name="cartridge-main-stat"]',
    );
    const level = container.querySelector<HTMLInputElement>('input[name="cartridge-level"]');
    expect(mainSelect?.disabled).toBe(true);
    expect(level?.disabled).toBe(true);
    expect(screen.queryByText('+ Add Sub Stat')).toBeNull();
    // Main Stat + Level + Substats groups all dimmed.
    expect(container.querySelectorAll('.is-gated').length).toBe(3);
  });

  it('enables main stat / level / substats once a cartridge and main stat are set', () => {
    const { container } = render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'CRIT Rate',
        })}
        {...defaultProps}
      />,
    );
    const mainSelect = container.querySelector<HTMLSelectElement>(
      'select[name="cartridge-main-stat"]',
    );
    const level = container.querySelector<HTMLInputElement>('input[name="cartridge-level"]');
    expect(mainSelect?.disabled).toBe(false);
    expect(level?.disabled).toBe(false);
    expect(screen.getByText('+ Add Sub Stat')).toBeInTheDocument();
    expect(container.querySelectorAll('.is-gated').length).toBe(0);
  });

  // --- Equip tab: main-gated substats + main/sub collision ---

  it('gates substats until a main stat is chosen, even with a cartridge equipped', () => {
    const { container } = render(
      <CartridgeEditorModal
        character={makeChar({ cartridgeId: firstCartridge.id, cartridgeRarity: 'S' })}
        {...defaultProps}
      />,
    );
    // Cartridge is set but main is null → main/level enabled, substats still gated.
    const mainSelect = container.querySelector<HTMLSelectElement>(
      'select[name="cartridge-main-stat"]',
    );
    expect(mainSelect?.disabled).toBe(false);
    expect(screen.queryByText('+ Add Sub Stat')).toBeNull();
    // Only the substats group carries the dim.
    expect(container.querySelectorAll('.is-gated').length).toBe(1);
  });

  it('offers the equipped main stat as a substat option (N2E main/sub roll independently)', () => {
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'CRIT Rate',
          cartridgeSubStats: ['ATK'],
        })}
        {...defaultProps}
      />,
    );
    const opts = Array.from(document.querySelectorAll('select[name="substat-type-0"] option')).map(
      (o) => (o as HTMLOptionElement).value,
    );
    expect(opts).toContain('CRIT Rate'); // the equipped main is a legal substat in N2E
  });

  it('still dedupes a substat already chosen by a sibling row', () => {
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'CRIT Rate',
          cartridgeSubStats: ['ATK%', 'HP%'],
        })}
        {...defaultProps}
      />,
    );
    // Row 0 holds 'ATK%'; row 1 (holding 'HP%') must not offer 'ATK%'.
    const row1 = Array.from(document.querySelectorAll('select[name="substat-type-1"] option')).map(
      (o) => (o as HTMLOptionElement).value,
    );
    expect(row1).not.toContain('ATK%');
    expect(row1).toContain('HP%'); // its own current value stays visible
  });

  it('does not prune a colliding substat when the main stat changes to it', () => {
    const onSaveCartridge = vi.fn();
    render(
      <CartridgeEditorModal
        character={makeChar({
          cartridgeId: firstCartridge.id,
          cartridgeRarity: 'S',
          cartridgeMainStat: 'ATK%',
          cartridgeSubStats: ['CRIT Rate', 'HP%'],
        })}
        {...defaultProps}
        onSaveCartridge={onSaveCartridge}
      />,
    );
    const select = document.querySelector(
      'select[name="cartridge-main-stat"]',
    ) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'CRIT Rate' } });
    // Only the main stat is saved; substats untouched (CRIT Rate stays as both main and sub).
    expect(onSaveCartridge).toHaveBeenCalledWith({ cartridgeMainStat: 'CRIT Rate' });
  });
});

describe('CartridgeEditorModal gear rating', () => {
  const base = firstCartridge.id.replace(/_orange$/, '');
  const rated = (cartridgeId: string) =>
    makeChar({
      cartridgeId,
      cartridgeMainStat: 'CRIT Rate',
      cartridgePreferences: {
        cartridgeId: firstCartridge.id,
        mainStats: [{ stat: 'CRIT Rate', operator: null, orderIndex: 0 }],
        subStats: [],
      },
    });

  it('grades a full match S, without a strip or farm mark', () => {
    const { container } = render(
      <CartridgeEditorModal character={rated(firstCartridge.id)} {...defaultProps} />,
    );
    expect(screen.getByRole('img', { name: 'Grade S' })).toBeInTheDocument();
    expect(container.querySelector('.gear-strip, .gear-farm-mark')).toBeNull();
  });

  it('marks a lower rarity as partly right and names the wanted one', () => {
    render(<CartridgeEditorModal character={rated(`${base}_purple`)} {...defaultProps} />);
    expect(screen.getByRole('list', { name: 'Cartridge match' })).toHaveTextContent(
      `Set want ${firstCartridge.name} (S)`,
    );
    expect(screen.getByRole('img', { name: 'Partly right' })).toBeInTheDocument();
  });

  it('asks for a target without one', () => {
    render(
      <CartridgeEditorModal
        character={makeChar({ cartridgeId: firstCartridge.id })}
        {...defaultProps}
      />,
    );
    expect(screen.getByText(/No target set/)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Grade/ })).not.toBeInTheDocument();
  });
});
