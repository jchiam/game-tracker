import { describe, it, expect, vi, afterEach } from 'vitest';

// A fixed Implement set catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/implementSets', async () => ({
  ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
}));
import { render, screen, fireEvent } from '@testing-library/react';
import { ImplementEditorModal } from '@/pages/silver-palace/components/ImplementEditorModal';
import type { SpTrackedCharacter } from '@/types';
import { SP_IMPLEMENT_SETS_FIXTURE } from '@/test/spImplementSets';

// Fixture catalog ids.
const EMBERS = 'embers-and-flame';
const SPOON = 'born-with-a-silver-spoon';
const ELITISM = 'elitism';

function makeCharacter(overrides: Partial<SpTrackedCharacter> = {}): SpTrackedCharacter {
  return {
    id: 'rex',
    name: 'Rex',
    rarity: 5,
    attribute: 'Fulmen',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: '/assets/silver-palace/characters/rex.webp',
    variants: null,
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
    ...overrides,
  };
}

const allOf = (setId: string) => ({
  implementHead: setId,
  implementNeck: setId,
  implementSecondary: setId,
  implementAccessory: setId,
});

type ModalProps = Parameters<typeof ImplementEditorModal>[0];

function renderModal(overrides: Partial<ModalProps> = {}) {
  const props: ModalProps = {
    character: makeCharacter(),
    onUpdateSlot: vi.fn(),
    onFillSet: vi.fn(),
    onUpdateSetPreferences: vi.fn(),
    onUpdateComments: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
  return { ...render(<ImplementEditorModal {...props} />), props };
}

const optionLabels = (container: HTMLElement, name: string) =>
  Array.from(container.querySelectorAll<HTMLOptionElement>(`select[name="${name}"] option`)).map(
    (o) => o.textContent,
  );

describe('ImplementEditorModal', () => {
  it('is titled with the character name', () => {
    renderModal();
    expect(screen.getByText('Implements — Rex')).toBeInTheDocument();
  });

  it('renders four slot cards in slot order, headed by the slot label', () => {
    const { container } = renderModal();
    const headers = Array.from(
      container.querySelectorAll('.equip-slot-card[data-slot] .equip-slot-header'),
    ).map((h) => h.textContent);
    expect(headers).toEqual(['Head', 'Neck', 'Secondary Weapon', 'Accessory']);
  });

  it('offers None first, then every set labelled with its piece for the slot', () => {
    const { container } = renderModal();
    const labels = optionLabels(container, 'implement-head-set');
    expect(labels[0]).toBe('None');
    expect(labels).toHaveLength(SP_IMPLEMENT_SETS_FIXTURE.length + 1);
    expect(labels).toContain("Embers and Flame · Phoenix' Nest");
    expect(optionLabels(container, 'implement-neck-set')).toContain(
      'Embers and Flame · Flickering Eyes',
    );
    // Alphabetical by set name.
    const names = labels.slice(1).map((l) => l!.split(' · ')[0]);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('appends a stale equipped id so the selection still displays', () => {
    const { container } = renderModal({
      character: makeCharacter({ implementSecondary: 'retired-set' }),
    });
    const select = container.querySelector<HTMLSelectElement>(
      'select[name="implement-secondary-set"]',
    )!;
    expect(select.value).toBe('retired-set');
    expect(optionLabels(container, 'implement-secondary-set').at(-1)).toBe('retired-set');
  });

  it('routes a set choice to onUpdateSlot', () => {
    const { container, props } = renderModal();
    fireEvent.change(container.querySelector('select[name="implement-neck-set"]')!, {
      target: { value: EMBERS },
    });
    expect(props.onUpdateSlot).toHaveBeenCalledWith('neck', EMBERS);
  });

  it('clears a slot with None', () => {
    const { container, props } = renderModal({
      character: makeCharacter({ implementHead: EMBERS }),
    });
    fireEvent.change(container.querySelector('select[name="implement-head-set"]')!, {
      target: { value: '' },
    });
    expect(props.onUpdateSlot).toHaveBeenCalledWith('head', null);
  });

  describe('anchor scroll', () => {
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    afterEach(() => {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    });

    it('scrolls the anchored slot card into view on open', () => {
      const spy = vi.fn();
      Element.prototype.scrollIntoView = spy;
      renderModal({ anchorSlot: 'accessory' });
      expect(spy).toHaveBeenCalledTimes(1);
      expect((spy.mock.contexts[0] as HTMLElement).dataset.slot).toBe('accessory');
    });
  });

  it('has only the Done action in its footer', () => {
    const { container, props } = renderModal();
    const footer = container.querySelector('.modal-footer');
    expect(footer?.querySelectorAll('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(props.onClose).toHaveBeenCalled();
  });

  describe('Set Fill', () => {
    it('offers one button per preferred set, in preference order', () => {
      renderModal({
        character: makeCharacter({ implementSetPreferences: [SPOON, EMBERS] }),
      });
      const buttons = screen.getAllByRole('button', { name: /×4$/ });
      expect(buttons.map((b) => b.textContent)).toEqual([
        'Born With a Silver Spoon ×4',
        'Embers and Flame ×4',
      ]);
    });

    it('sits above the slot cards', () => {
      const { container } = renderModal({
        character: makeCharacter({ implementSetPreferences: [EMBERS] }),
      });
      const cards = container.querySelectorAll('.equip-slot-card');
      expect(cards[0]).toHaveClass('implement-fill-card');
    });

    it('fills the chosen set', () => {
      const { props } = renderModal({
        character: makeCharacter({ implementSetPreferences: [EMBERS] }),
      });
      fireEvent.click(screen.getByRole('button', { name: 'Embers and Flame ×4' }));
      expect(props.onFillSet).toHaveBeenCalledWith(EMBERS);
    });

    it('is enabled over mixed slots', () => {
      renderModal({
        character: makeCharacter({
          implementHead: SPOON,
          implementNeck: ELITISM,
          implementSetPreferences: [EMBERS],
        }),
      });
      expect(screen.getByRole('button', { name: 'Embers and Flame ×4' })).toBeEnabled();
    });

    it('disables the button of the set already complete', () => {
      const { props } = renderModal({
        character: makeCharacter({ ...allOf(EMBERS), implementSetPreferences: [EMBERS, SPOON] }),
      });
      const button = screen.getByRole('button', { name: 'Embers and Flame ×4' });
      expect(button).toBeDisabled();
      fireEvent.click(button);
      expect(props.onFillSet).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Born With a Silver Spoon ×4' })).toBeEnabled();
    });

    it('shows no buttons without preferences', () => {
      const { container } = renderModal();
      expect(screen.queryByRole('button', { name: /×4$/ })).toBeNull();
      expect(container.querySelector('.implement-fill-card')).toBeNull();
    });

    it('offers no button for a stale preferred id', () => {
      renderModal({
        character: makeCharacter({ implementSetPreferences: ['retired-set', EMBERS] }),
      });
      expect(screen.getAllByRole('button', { name: /×4$/ }).map((b) => b.textContent)).toEqual([
        'Embers and Flame ×4',
      ]);
    });
  });

  describe('Build Preferences tab', () => {
    it('shows the ranked preferred-sets list then the comments, with no stat chains', () => {
      const { container } = renderModal({
        character: makeCharacter({ implementSetPreferences: [EMBERS], implementComments: 'hi' }),
      });
      fireEvent.click(screen.getByRole('button', { name: 'Build Preferences' }));
      const sections = Array.from(container.querySelectorAll('.pref-section'));
      expect(sections).toHaveLength(2);
      expect(sections[0]).toHaveTextContent('Preferred Sets');
      expect(sections[1].querySelector('textarea')).toHaveValue('hi');
    });

    it('offers every catalog set, alphabetical by name, as a preference', () => {
      const first = SP_IMPLEMENT_SETS_FIXTURE[0];
      const { container } = renderModal({
        character: makeCharacter({ implementSetPreferences: [first.id] }),
      });
      fireEvent.click(screen.getByRole('button', { name: 'Build Preferences' }));
      const options = Array.from(
        container.querySelectorAll<HTMLOptionElement>('select[name="implement-pref-rex-0"] option'),
      ).map((o) => o.textContent);
      expect(options).toEqual(SP_IMPLEMENT_SETS_FIXTURE.map((s) => s.name));
    });
    it('routes comment edits to onUpdateComments', () => {
      const { container, props } = renderModal();
      fireEvent.click(screen.getByRole('button', { name: 'Build Preferences' }));
      fireEvent.change(container.querySelector('textarea')!, { target: { value: 'crit' } });
      expect(props.onUpdateComments).toHaveBeenCalledWith('crit');
    });
  });
});
