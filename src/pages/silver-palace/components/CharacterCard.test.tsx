import { describe, it, expect, vi, beforeEach } from 'vitest';

// A fixed Implement set catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/implementSets', async () => ({
  ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
}));
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CharacterCard } from '@/pages/silver-palace/components/CharacterCard';
import type { SpTrackedCharacter } from '@/types';
import { getProgressStyle } from '@/utils/progressGradient';

// A fixed Motive catalog keeps the Identity-scoping assertions independent of
// the generated data: four Hero Motives (authored out of display order, two of
// them sharing a name), one Guardian, one Witness.
vi.mock('@/data/silver-palace/motives', () => ({
  ALL_SP_MOTIVES: [
    {
      id: 'lantern',
      name: 'Lantern',
      rarity: 4,
      identity: 'Hero',
      imageUrl: '/assets/silver-palace/motives/lantern.webp',
    },
    {
      id: 'twin-alt',
      name: 'Twin',
      rarity: 5,
      identity: 'Hero',
      imageUrl: '/assets/silver-palace/motives/twin-alt.webp',
    },
    {
      id: 'twin',
      name: 'Twin',
      rarity: 5,
      identity: 'Hero',
      imageUrl: '/assets/silver-palace/motives/twin.webp',
    },
    {
      id: 'aurora',
      name: 'Aurora',
      rarity: 5,
      identity: 'Hero',
      imageUrl: '/assets/silver-palace/motives/aurora.webp',
    },
    {
      id: 'bulwark',
      name: 'Bulwark',
      rarity: 5,
      identity: 'Guardian',
      imageUrl: '/assets/silver-palace/motives/bulwark.webp',
    },
    {
      id: 'ledger',
      name: 'Ledger',
      rarity: 3,
      identity: 'Witness',
      imageUrl: '/assets/silver-palace/motives/ledger.webp',
    },
  ],
}));

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => `mug:${path}`,
  getSpImplementSetIconUrl: (path: string) => `icon:${path}`,
}));

const baseCharacter: SpTrackedCharacter = {
  id: 'rex',
  name: 'Rex',
  rarity: 5,
  attribute: 'Fulmen',
  identity: 'Hero',
  combatStyle: 'Duelist',
  imageUrl: '/assets/silver-palace/characters/rex.webp',
  variants: null,
  dbId: 'db-1',
  isFavorited: false,
  level: 45,
  psyche: 2,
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
};

const withMotive: SpTrackedCharacter = {
  ...baseCharacter,
  motiveId: 'aurora',
  motiveLevel: 60,
  motiveRank: 3,
};

const withVariants: SpTrackedCharacter = {
  ...baseCharacter,
  id: 'detective',
  name: 'Detective',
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

// The static line joins its spans with non-breaking spaces; normalize all whitespace.
const lineText = (container: HTMLElement) =>
  container.querySelector('.game-card-static-line')?.textContent?.replace(/\s/g, ' ');

const portrait = (container: HTMLElement) =>
  container.querySelector('.game-card-image') as HTMLImageElement;

describe('CharacterCard', () => {
  const defaultProps = {
    character: baseCharacter,
    onRemove: vi.fn(),
    onUpdateLevel: vi.fn(),
    onUpdatePsyche: vi.fn(),
    onUpdateMethodProgress: vi.fn(),
    onUpdateAvatarVariant: vi.fn(),
    onUpdateMotive: vi.fn(),
    onUpdateMotivePreferences: vi.fn(),
    onToggleFavorite: vi.fn(),
    onOpenImplements: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // The edit body is aria-hidden until the edit toggle is clicked.
  async function enterEditMode(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByTitle('Edit'));
  }

  const motiveSelect = (container: HTMLElement) =>
    container.querySelector('select[name="motive-rex"]') as HTMLSelectElement;

  it('shows completion in the header', () => {
    const { container } = render(<CharacterCard {...defaultProps} />);
    const header = container.querySelector('.game-card-header')!;
    expect(header.querySelector('.build-readout')).toHaveTextContent(
      /^Complete\d+%No Implement set target$/,
    );
    expect(container.querySelector('.score-badge')).toBeNull();
  });

  it('lists its completion parts in the edit view', () => {
    const { container } = render(<CharacterCard {...defaultProps} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /^Complete \d+%$/ }));
    const rows = [...container.querySelectorAll('.completion-breakdown-row')];
    expect(rows.map((row) => row.firstElementChild!.textContent)).toEqual([
      'Level',
      'Methods',
      'Motive equipped',
      'Motive level',
      'Implements equipped',
      'Implement set',
    ]);
  });

  it('wears the temper edge in its completion colour', () => {
    const { container } = render(<CharacterCard {...defaultProps} />);
    const card = container.querySelector<HTMLElement>('.game-card.has-temper-edge')!;
    const readout = container.querySelector<HTMLElement>('.build-readout-value')!;
    expect(card.style.getPropertyValue('--temper')).toBe(readout.style.color);
  });

  it('renders name with rarity, Reactor Attribute, and Identity badges', () => {
    render(<CharacterCard {...defaultProps} />);
    expect(screen.getByText('Rex')).toBeInTheDocument();
    expect(screen.getByText('5★').className).toBe('game-badge sp-rarity-badge sp-rarity-5');
    expect(screen.getByText('Fulmen').className).toBe(
      'game-badge sp-attribute-badge sp-attribute-fulmen',
    );
    expect(screen.getByText('Hero').className).toBe(
      'game-badge sp-identity-badge sp-identity-hero',
    );
  });

  it('renders a 4★ rarity badge', () => {
    render(<CharacterCard {...defaultProps} character={{ ...baseCharacter, rarity: 4 }} />);
    expect(screen.getByText('4★').className).toBe('game-badge sp-rarity-badge sp-rarity-4');
  });

  it('renders unknown Attribute and Identity strings verbatim with the neutral fallback class', () => {
    render(
      <CharacterCard
        {...defaultProps}
        character={{ ...baseCharacter, attribute: 'Umbra', identity: 'Oracle' }}
      />,
    );
    expect(screen.getByText('Umbra').className).toBe(
      'game-badge sp-attribute-badge sp-attribute-unknown',
    );
    expect(screen.getByText('Oracle').className).toBe(
      'game-badge sp-identity-badge sp-identity-unknown',
    );
  });

  it('does not render the Combat Style anywhere on the card', () => {
    render(<CharacterCard {...defaultProps} />);
    expect(screen.queryByText('Duelist')).not.toBeInTheDocument();
  });

  it('renders the level and Psyche (P prefix) summary chips', () => {
    const { container } = render(<CharacterCard {...defaultProps} />);
    const chips = Array.from(container.querySelectorAll('.stat-chip')).map((c) => c.textContent);
    expect(chips).toEqual(['Lv 45', 'P2']);
  });

  it('level slider spans 1–80 and reports changes', () => {
    const { container } = render(<CharacterCard {...defaultProps} />);
    const slider = container.querySelector('input[name="level-rex"]') as HTMLInputElement;
    expect(slider.min).toBe('1');
    expect(slider.max).toBe('80');
    fireEvent.change(slider, { target: { value: '80' } });
    expect(defaultProps.onUpdateLevel).toHaveBeenCalledWith('rex', 80);
  });

  it('renders the Psyche row as P0–P6 and reports the numeric rank', async () => {
    const user = userEvent.setup();
    const { container } = render(<CharacterCard {...defaultProps} />);
    await enterEditMode(user);
    const rungs = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.psyche-row .toggle-btn'),
    );
    expect(rungs.map((b) => b.textContent)).toEqual(['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
    expect(rungs[2]).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'P6' }));
    expect(defaultProps.onUpdatePsyche).toHaveBeenCalledWith('rex', 6);
  });

  describe('Methods', () => {
    const at = (methodProgress: number) => (
      <CharacterCard {...defaultProps} character={{ ...baseCharacter, methodProgress }} />
    );
    const chips = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.stat-chip')).map((c) => c.textContent);
    const readout = () =>
      screen.getByText('Methods', { selector: '.section-header *' }).closest('.section-header');

    it('shows no Method chip at 0', () => {
      const { container } = render(at(0));
      expect(chips(container)).toEqual(['Lv 45', 'P2']);
    });

    it('shows a Gated chip without an icon at 1', () => {
      const { container } = render(at(1));
      expect(chips(container)).toEqual(['Lv 45', 'P2', 'Gated']);
      expect(container.querySelector('.stat-chip img')).toBeNull();
    });

    it('shows a maxed chip at 2', () => {
      const { container } = render(at(2));
      expect(chips(container)).toEqual(['Lv 45', 'P2', 'Methods ✓']);
    });

    it('reports the picked milestone, and 0 when it is deselected', async () => {
      const user = userEvent.setup();
      const { rerender } = render(at(0));
      await enterEditMode(user);
      await user.click(screen.getByRole('button', { name: 'Lv9' }));
      expect(defaultProps.onUpdateMethodProgress).toHaveBeenLastCalledWith('rex', 1);
      await user.click(screen.getByRole('button', { name: 'Lv10' }));
      expect(defaultProps.onUpdateMethodProgress).toHaveBeenLastCalledWith('rex', 2);
      rerender(at(2));
      await user.click(screen.getByRole('button', { name: 'Lv10' }));
      expect(defaultProps.onUpdateMethodProgress).toHaveBeenLastCalledWith('rex', 0);
    });

    it.each([
      [0, '—'],
      [1, 'Gated'],
      [2, 'Maxed'],
    ])('reads out progress %i as %s', async (progress, text) => {
      const user = userEvent.setup();
      render(at(progress));
      await enterEditMode(user);
      expect(readout()).toHaveTextContent(text);
    });
  });

  describe('section order', () => {
    const labels = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.section-header')).map((el) =>
        el.textContent?.replace(/\d+ \/ \d+|P\d|—/g, '').trim(),
      );

    it('is Level → Psyche → Methods → Motive → Preferred Motives → Implements without variants', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      expect(labels(container)).toEqual([
        'Level',
        'Psyche',
        'Methods',
        'Motive',
        'Preferred Motives',
        'Slots',
      ]);
      const groups = Array.from(container.querySelectorAll('.card-section-group-header'));
      expect(groups.map((g) => g.textContent)).toEqual(['Implements']);
      // The Implements group comes after every section outside it.
      const preferred = Array.from(container.querySelectorAll('.section-header')).find((h) =>
        h.textContent?.includes('Preferred Motives'),
      )!;
      expect(
        Boolean(preferred.compareDocumentPosition(groups[0]) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);
    });

    it('puts Avatar between Methods and Motive with variants', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} character={withVariants} />);
      await enterEditMode(user);
      expect(labels(container)).toEqual([
        'Level',
        'Psyche',
        'Methods',
        'Avatar',
        'Motive',
        'Preferred Motives',
        'Slots',
      ]);
    });

    it('orders the Motive controls picker → level → rank', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      const picker = motiveSelect(container);
      const level = container.querySelector('input[name="motive-level-rex"]') as HTMLElement;
      const rank = container.querySelector('.motive-rank-row') as HTMLElement;
      const follows = (a: HTMLElement, b: HTMLElement) =>
        Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(follows(picker, level)).toBe(true);
      expect(follows(level, rank)).toBe(true);
    });
  });

  describe('Implements', () => {
    // Fixture catalog ids; short names Embers, Spoon and Grime.
    const EMBERS = 'embers-and-flame';
    const SPOON = 'born-with-a-silver-spoon';
    const GRIME = 'city-grime-alliance';
    const withImplements = (over: Partial<SpTrackedCharacter>): SpTrackedCharacter => ({
      ...baseCharacter,
      ...over,
    });
    const allEmbers = {
      implementHead: EMBERS,
      implementNeck: EMBERS,
      implementSecondary: EMBERS,
      implementAccessory: EMBERS,
    };
    const lines = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.game-card-static-line'));
    const digestText = (container: HTMLElement) =>
      lines(container)[1].textContent?.replace(/\s/g, ' ');
    const cells = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<HTMLElement>('.equip-slot-cell'));

    describe('digest line', () => {
      it('renders as the second summary line, below the Motive line', () => {
        const { container } = render(<CharacterCard {...defaultProps} />);
        expect(lines(container)).toHaveLength(2);
      });

      it('reads a complete set as its short name ×4', () => {
        const { container } = render(
          <CharacterCard {...defaultProps} character={withImplements(allEmbers)} />,
        );
        expect(digestText(container)).toBe('Embers ×4');
      });

      it('lists mixed sets by count, joined by a dot', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({
              implementHead: SPOON,
              implementNeck: GRIME,
              implementSecondary: SPOON,
            })}
          />,
        );
        expect(digestText(container)).toBe('Spoon ×2 · Grime ×1');
      });

      it('renders a dimmed dash when nothing is equipped', () => {
        const { container } = render(<CharacterCard {...defaultProps} />);
        expect(lines(container)[1].querySelector('.no-implements')).toHaveTextContent('—');
      });

      it('shows #1 in full teal for the first preferred set complete', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({ ...allEmbers, implementSetPreferences: [EMBERS, SPOON] })}
          />,
        );
        const badge = lines(container)[1].querySelector<HTMLElement>('.pref-match-badge')!;
        expect(badge).toHaveTextContent('#1');
        expect(badge.style.color).toBe('rgb(64, 200, 160)');
      });

      it('shows n/4 progress toward a preferred set, beside the dash when empty', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({ implementSetPreferences: [EMBERS] })}
          />,
        );
        expect(lines(container)[1].querySelector('.pref-match-badge')).toHaveTextContent('0/4');
      });

      it('colours Off-build rust', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({ ...allEmbers, implementSetPreferences: [SPOON] })}
          />,
        );
        const badge = lines(container)[1].querySelector<HTMLElement>('.pref-match-badge')!;
        expect(badge).toHaveTextContent('Off-build');
        expect(badge.style.color).toBe(getProgressStyle(0, 0, 1).color);
      });

      it('renders no badge without preferred sets', () => {
        const { container } = render(
          <CharacterCard {...defaultProps} character={withImplements(allEmbers)} />,
        );
        expect(lines(container)[1].querySelector('.pref-match-badge')).toBeNull();
      });
    });

    describe('slot grid', () => {
      it('shows set icons on filled slots and glyphs on empty ones, in slot order', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({ implementHead: EMBERS, implementNeck: SPOON })}
          />,
        );
        const grid = cells(container);
        expect(grid.map((c) => c.dataset.slot)).toEqual(['head', 'neck', 'secondary', 'accessory']);
        expect(grid.map((c) => c.classList.contains('active'))).toEqual([true, true, false, false]);
        expect(grid[0].querySelector('img')).toHaveAttribute(
          'src',
          'icon:/assets/silver-palace/implement-sets/embers-and-flame.webp',
        );
        expect(grid[2].querySelector('img')).toBeNull();
        expect(grid[2].querySelector('.equip-slot-icon')).not.toBeNull();
      });

      it('titles each cell with the slot and, when filled, the set', () => {
        const { container } = render(
          <CharacterCard {...defaultProps} character={withImplements({ implementHead: EMBERS })} />,
        );
        expect(cells(container).map((c) => c.title)).toEqual([
          'Head - Embers and Flame',
          'Neck',
          'Secondary Weapon',
          'Accessory',
        ]);
      });

      it('falls back to the active glyph when the icon fails to load', () => {
        const { container } = render(
          <CharacterCard {...defaultProps} character={withImplements({ implementHead: EMBERS })} />,
        );
        fireEvent.error(cells(container)[0].querySelector('img')!);
        const cell = cells(container)[0];
        expect(cell.querySelector('img')).toBeNull();
        expect(cell.querySelector('.equip-slot-icon')).not.toBeNull();
        expect(cell).toHaveClass('active');
      });

      it('shows a stale set id as an active glyph titled with the raw id', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({ implementAccessory: 'retired-set' })}
          />,
        );
        const cell = cells(container)[3];
        expect(cell).toHaveClass('active');
        expect(cell.title).toBe('Accessory - retired-set');
      });

      it('opens the Implement editor on the clicked slot', async () => {
        const user = userEvent.setup();
        const { container } = render(<CharacterCard {...defaultProps} />);
        await enterEditMode(user);
        await user.click(cells(container)[3]);
        expect(defaultProps.onOpenImplements).toHaveBeenCalledWith('rex', 'accessory');
      });
    });

    describe('Target Build readout', () => {
      it('shows preferred set badges in order, then the comments', () => {
        const { container } = render(
          <CharacterCard
            {...defaultProps}
            character={withImplements({
              implementSetPreferences: [SPOON, EMBERS],
              implementComments: 'crit first',
            })}
          />,
        );
        const readout = container.querySelector('.build-prefs-display')!;
        expect(
          Array.from(readout.querySelectorAll('.pref-stat-badge')).map((b) => b.textContent),
        ).toEqual(['Born With a Silver Spoon', 'Embers and Flame']);
        expect(readout.querySelector('.pref-comments-text')).toHaveTextContent('crit first');
      });

      it('is hidden with no preferred sets and no comments', () => {
        const { container } = render(<CharacterCard {...defaultProps} />);
        expect(container.querySelector('.build-prefs-display')).toBeNull();
      });
    });
  });

  describe('Avatar control', () => {
    const avatarButtons = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<HTMLButtonElement>('.avatar-row .toggle-btn'));
    const pressed = (container: HTMLElement) =>
      avatarButtons(container).map((b) => b.getAttribute('aria-pressed'));

    it('is absent for a character without variants', () => {
      const { container } = render(<CharacterCard {...defaultProps} />);
      expect(container.querySelector('.avatar-row')).toBeNull();
      expect(screen.queryByText('Avatar')).not.toBeInTheDocument();
    });

    it('is absent for an empty variant list', () => {
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...baseCharacter, variants: [] }} />,
      );
      expect(container.querySelector('.avatar-row')).toBeNull();
    });

    it('offers one button per variant label and reports the picked id', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} character={withVariants} />);
      await enterEditMode(user);
      expect(avatarButtons(container).map((b) => b.textContent)).toEqual(['Male', 'Female']);
      await user.click(screen.getByRole('button', { name: 'Female' }));
      expect(defaultProps.onUpdateAvatarVariant).toHaveBeenCalledWith('detective', 'female');
    });

    it('shows the first variant selected while no variant is stored', () => {
      const { container } = render(<CharacterCard {...defaultProps} character={withVariants} />);
      expect(pressed(container)).toEqual(['true', 'false']);
    });

    it('shows the first variant selected for a stale stored id', () => {
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...withVariants, avatarVariant: 'hugin' }} />,
      );
      expect(pressed(container)).toEqual(['true', 'false']);
    });

    it('shows the stored variant selected', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withVariants, avatarVariant: 'female' }}
        />,
      );
      expect(pressed(container)).toEqual(['false', 'true']);
    });

    it('never clears the choice: pressing the selected variant sends its id, not null', async () => {
      const user = userEvent.setup();
      render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withVariants, avatarVariant: 'female' }}
        />,
      );
      await enterEditMode(user);
      await user.click(screen.getByRole('button', { name: 'Female' }));
      await user.click(screen.getByRole('button', { name: 'Male' }));
      const sent = defaultProps.onUpdateAvatarVariant.mock.calls.map(([, variant]) => variant);
      expect(sent.at(-1)).toBe('male');
      expect(sent).not.toContain(null);
    });
  });

  describe('portrait', () => {
    it('uses the first variant image when no variant is chosen', () => {
      const { container } = render(<CharacterCard {...defaultProps} character={withVariants} />);
      expect(portrait(container)).toHaveAttribute(
        'src',
        'mug:/assets/silver-palace/characters/detective--male.webp',
      );
    });

    it('uses the chosen variant image', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withVariants, avatarVariant: 'female' }}
        />,
      );
      expect(portrait(container)).toHaveAttribute(
        'src',
        'mug:/assets/silver-palace/characters/detective--female.webp',
      );
    });

    it('falls back to the first variant image for a stale variant id', () => {
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...withVariants, avatarVariant: 'hugin' }} />,
      );
      expect(portrait(container)).toHaveAttribute(
        'src',
        'mug:/assets/silver-palace/characters/detective--male.webp',
      );
    });
  });

  describe('Motive summary line', () => {
    it('renders a dimmed dash and no match badge when no Motive is equipped', () => {
      const { container } = render(<CharacterCard {...defaultProps} />);
      expect(container.querySelector('.no-motive')).toHaveTextContent('—');
      expect(container.querySelector('.pref-match-badge')).toBeNull();
    });

    it('renders the Motive name, level, and R-prefixed rank', () => {
      const { container } = render(<CharacterCard {...defaultProps} character={withMotive} />);
      expect(lineText(container)).toBe('Aurora · Lv 60 · R3');
      expect(container.querySelector('.no-motive')).toBeNull();
    });

    it('falls back to the stored id when the Motive is missing from the catalog', () => {
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...withMotive, motiveId: 'ghost' }} />,
      );
      expect(lineText(container)).toContain('ghost');
    });
  });

  describe('match badge', () => {
    const badge = (container: HTMLElement) => container.querySelector('.pref-match-badge');

    it('shows #1 for the first-choice Motive', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withMotive, motivePreferences: ['aurora', 'twin'] }}
        />,
      );
      expect(badge(container)).toHaveTextContent('#1');
    });

    it('shows the lower rank for a later preference', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withMotive, motivePreferences: ['twin', 'lantern', 'aurora'] }}
        />,
      );
      expect(badge(container)).toHaveTextContent('#3');
    });

    it('shows Off-build when the equipped Motive is not preferred', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withMotive, motivePreferences: ['twin'] }}
        />,
      );
      expect(badge(container)).toHaveTextContent('Off-build');
    });

    it('tells two same-named Motives apart by id', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withMotive, motiveId: 'twin-alt', motivePreferences: ['twin'] }}
        />,
      );
      expect(badge(container)).toHaveTextContent('Off-build');
    });

    // The pill takes its colours from the shared progress gradient: full for the
    // first choice, stepping down by rank, and the bottom of the scale off-build.
    it('colours the badge from the progress gradient by rank', () => {
      const colours = (motivePreferences: string[]) => {
        const { container, unmount } = render(
          <CharacterCard {...defaultProps} character={{ ...withMotive, motivePreferences }} />,
        );
        const { color, borderColor } = (badge(container) as HTMLElement).style;
        unmount();
        return { color, borderColor };
      };
      const expected = (value: number, max: number) => {
        const probe = document.createElement('span');
        const ps = getProgressStyle(value, 0, max);
        probe.style.color = ps.color;
        probe.style.borderColor = ps.borderColor;
        return { color: probe.style.color, borderColor: probe.style.borderColor };
      };
      const first = colours(['aurora', 'twin', 'lantern']);
      const third = colours(['twin', 'lantern', 'aurora']);
      const offBuild = colours(['twin']);
      expect(first).toEqual(expected(3, 3));
      expect(third).toEqual(expected(1, 3));
      expect(offBuild).toEqual(expected(0, 1));
      expect(first.color).not.toBe(offBuild.color);
    });

    it('hides the badge when the preference list is empty', () => {
      const { container } = render(<CharacterCard {...defaultProps} character={withMotive} />);
      expect(badge(container)).toBeNull();
    });

    it('hides the badge when preferences exist but no Motive is equipped', () => {
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...baseCharacter, motivePreferences: ['aurora'] }}
        />,
      );
      expect(badge(container)).toBeNull();
    });
  });

  describe('Motive editor', () => {
    it('offers only same-Identity Motives, 5★ first then alphabetical, after No Motive', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      expect(Array.from(motiveSelect(container).options).map((o) => o.textContent)).toEqual([
        'No Motive',
        'Aurora (5★)',
        'Twin (5★)',
        'Twin (5★)',
        'Lantern (4★)',
      ]);
    });

    it('keeps two same-named Motives as separate options keyed by id', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      const twins = Array.from(motiveSelect(container).options)
        .filter((o) => o.textContent === 'Twin (5★)')
        .map((o) => o.value);
      expect(twins.sort()).toEqual(['twin', 'twin-alt']);
      await user.selectOptions(motiveSelect(container), 'twin-alt');
      expect(defaultProps.onUpdateMotive).toHaveBeenCalledWith('rex', { motiveId: 'twin-alt' });
    });

    it('appends an equipped off-Identity Motive so the selection stays visible', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...withMotive, motiveId: 'bulwark' }} />,
      );
      await enterEditMode(user);
      const select = motiveSelect(container);
      expect(select.value).toBe('bulwark');
      const values = Array.from(select.options).map((o) => o.value);
      expect(values).toHaveLength(6);
      expect(values[0]).toBe('');
      expect(values.at(-1)).toBe('bulwark');
      expect(values).not.toContain('ledger');
    });

    it('offers an equipped off-Identity Motive in the preferred list too', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <CharacterCard
          {...defaultProps}
          character={{ ...withMotive, motiveId: 'bulwark', motivePreferences: ['aurora'] }}
        />,
      );
      await enterEditMode(user);
      const row = container.querySelector('select[name="motive-pref-rex-0"]') as HTMLSelectElement;
      const values = Array.from(row.options).map((o) => o.value);
      expect(values).toContain('bulwark');
      expect(values).not.toContain('ledger');
    });

    it('shows only No Motive when no catalog Motive shares the Identity', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <CharacterCard {...defaultProps} character={{ ...baseCharacter, identity: 'Outlaw' }} />,
      );
      await enterEditMode(user);
      expect(Array.from(motiveSelect(container).options).map((o) => o.textContent)).toEqual([
        'No Motive',
      ]);
    });

    it('equips and unequips through onUpdateMotive', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      await user.selectOptions(motiveSelect(container), 'aurora');
      expect(defaultProps.onUpdateMotive).toHaveBeenCalledWith('rex', { motiveId: 'aurora' });
      await user.selectOptions(motiveSelect(container), '');
      expect(defaultProps.onUpdateMotive).toHaveBeenLastCalledWith('rex', { motiveId: null });
    });

    it('Motive level slider spans 1–80 and reports through onUpdateMotive', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} character={withMotive} />);
      await enterEditMode(user);
      const slider = container.querySelector('input[name="motive-level-rex"]') as HTMLInputElement;
      expect(slider.min).toBe('1');
      expect(slider.max).toBe('80');
      fireEvent.change(slider, { target: { value: '30' } });
      expect(defaultProps.onUpdateMotive).toHaveBeenCalledWith('rex', { motiveLevel: 30 });
    });

    it('renders the Motive rank row as R1–R5 and reports the numeric rank', async () => {
      const user = userEvent.setup();
      const { container } = render(<CharacterCard {...defaultProps} character={withMotive} />);
      await enterEditMode(user);
      const rungs = Array.from(
        container.querySelectorAll<HTMLButtonElement>('.motive-rank-row .toggle-btn'),
      );
      expect(rungs.map((b) => b.textContent)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5']);
      expect(rungs[2]).toHaveAttribute('aria-pressed', 'true');
      await user.click(rungs[4]);
      expect(defaultProps.onUpdateMotive).toHaveBeenCalledWith('rex', { motiveRank: 5 });
    });

    it('adds the first same-Identity Motive through onUpdateMotivePreferences', async () => {
      const user = userEvent.setup();
      render(<CharacterCard {...defaultProps} />);
      await enterEditMode(user);
      await user.click(screen.getByRole('button', { name: '+ Add Motive' }));
      expect(defaultProps.onUpdateMotivePreferences).toHaveBeenCalledWith('rex', ['aurora']);
    });

    it('keeps the edit body hidden while collapsed', () => {
      const { container } = render(<CharacterCard {...defaultProps} character={withMotive} />);
      expect(container.querySelector('.game-card-edit-body')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    });
  });

  it('calls onRemove from the remove control', async () => {
    const user = userEvent.setup();
    render(<CharacterCard {...defaultProps} />);
    await user.click(screen.getByTitle('Remove Character'));
    await user.click(screen.getByTitle('Confirm remove Character'));
    expect(defaultProps.onRemove).toHaveBeenCalledWith('rex', expect.any(Object));
  });

  it('calls onToggleFavorite from the favorite control', async () => {
    const user = userEvent.setup();
    const { container } = render(<CharacterCard {...defaultProps} />);
    await user.click(container.querySelector('.favorite-btn') as HTMLButtonElement);
    expect(defaultProps.onToggleFavorite).toHaveBeenCalledWith('rex', true);
  });

  it('fires onEditCommit when the edit toggle collapses the card', async () => {
    const user = userEvent.setup();
    const onEditCommit = vi.fn();
    render(<CharacterCard {...defaultProps} onEditCommit={onEditCommit} />);
    await enterEditMode(user);
    await user.click(screen.getByTitle('Done editing'));
    expect(onEditCommit).toHaveBeenCalledTimes(1);
  });
});
