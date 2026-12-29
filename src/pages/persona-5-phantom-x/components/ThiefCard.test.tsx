import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThiefCard } from './ThiefCard';
import type { P5xTrackedThief } from '@/types';
import { getProgressStyle } from '@/utils/progressGradient';
import { calculateRevelationScore } from '@/utils/revelationScoring';

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => path,
  getItemIconUrl: (path: string) => path,
}));

function makeThief(overrides: Partial<P5xTrackedThief> = {}): P5xTrackedThief {
  return {
    id: 'ann-takamaki',
    name: 'Ann Takamaki',
    codename: 'Panther',
    personaName: 'Carmen',
    rarity: 5,
    role: 'Multi-target',
    element: 'Fire',
    imageUrl: '/assets/persona-5-phantom-x/thieves/ann-takamaki.webp',
    hasMindscapeCore: false,
    dbId: 'db-1',
    isFavorited: false,
    level: 45,
    awareness: 3,
    skillProgress: 0,
    mindscapeProgress: 0,
    mindscapeCoreProgress: 0,
    weaponRarity: 2,
    weaponLevel: 1,
    weaponForge: 0,
    revelations: { sun: null, moon: null, star: null, sky: null, space: null },
    revelationPreferences: {
      heavensSetId: null,
      spaceSetId: null,
      mainStats: { moon: [], star: [], sky: [] },
      subStats: [],
      comments: '',
    },
    ...overrides,
  };
}

describe('ThiefCard', () => {
  const defaultProps = {
    thief: makeThief(),
    onRemove: vi.fn(),
    onUpdateLevel: vi.fn(),
    onUpdateAwareness: vi.fn(),
    onUpdateSkillProgress: vi.fn(),
    onToggleFavorite: vi.fn(),
    onUpdateMindscapeProgress: vi.fn(),
    onUpdateMindscapeCoreProgress: vi.fn(),
    onUpdateWeaponRarity: vi.fn(),
    onUpdateWeaponLevel: vi.fn(),
    onUpdateWeaponForge: vi.fn(),
    onOpenRevelations: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // --- Render ---

  it('shows completion in the header', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    const header = container.querySelector('.game-card-header')!;
    expect(header.querySelector('.build-readout')).toHaveTextContent(/^Complete\d+%GearNo target$/);
  });

  it('lists its completion parts in the edit view', () => {
    const { container } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ hasMindscapeCore: true })} />,
    );
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /^Complete \d+%$/ }));
    const rows = [...container.querySelectorAll('.completion-breakdown-row')];
    expect(rows.map((row) => row.firstElementChild!.textContent)).toEqual([
      'Level',
      'Skills',
      'Mindscape',
      'Mindscape Core',
      'Weapon level',
      'Revelation score',
    ]);
  });

  it('leaves Mindscape Core out of the breakdown of a thief without one, and rescales the rest', () => {
    const { container } = render(<ThiefCard {...defaultProps} thief={makeThief({ level: 80 })} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /^Complete \d+%$/ }));
    const rows = [...container.querySelectorAll('.completion-breakdown-row')];
    expect(rows[0]).toHaveTextContent('Level 22.2 / 22.2');
    expect(rows.map((row) => row.firstElementChild!.textContent)).not.toContain('Mindscape Core');
  });

  it('wears the temper edge in its completion colour', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    const card = container.querySelector<HTMLElement>('.game-card.has-temper-edge')!;
    const readout = container.querySelector<HTMLElement>('.build-readout-value')!;
    expect(card.style.getPropertyValue('--temper')).toBe(readout.style.color);
  });

  it('renders thief name and role/element badges', () => {
    render(<ThiefCard {...defaultProps} />);
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();
    expect(screen.getByText('Multi-target')).toBeInTheDocument();
    expect(screen.getByText('Fire')).toBeInTheDocument();
  });

  it('slugs verbatim source values into badge modifier classes', () => {
    render(<ThiefCard {...defaultProps} />);
    expect(screen.getByText('Multi-target').className).toBe(
      'game-badge p5x-role-badge p5x-role-multi-target',
    );
    expect(screen.getByText('Fire').className).toBe(
      'game-badge p5x-element-badge p5x-element-fire',
    );
  });

  it('renders level and awareness stat chips', () => {
    render(<ThiefCard {...defaultProps} />);
    expect(screen.getByText('Lv 45')).toBeInTheDocument();
    expect(screen.getAllByText('A3').length).toBeGreaterThanOrEqual(1);
  });

  it('renders the bound Persona name as the static line', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    const line = container.querySelector('.game-card-static-line');
    expect(line).toHaveTextContent('Carmen');
  });

  it('does not render a rarity-star indicator', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    expect(container.querySelector('.rarity-indicator')).toBeNull();
    expect(screen.queryByText('★★★★★')).not.toBeInTheDocument();
  });

  // --- Investment gradient wiring (shared rust→teal color language) ---

  it('colors the level chip by investment — rust at min, teal at max', () => {
    const { rerender } = render(<ThiefCard {...defaultProps} thief={makeThief({ level: 1 })} />);
    const lowChip = screen.getByText('Lv 1');
    expect(lowChip.style.color).toBe('rgb(138, 96, 80)'); // rust
    expect(lowChip.style.borderColor).toBe('rgba(138, 96, 80, 0.5)');

    rerender(<ThiefCard {...defaultProps} thief={makeThief({ level: 80 })} />);
    expect(screen.getByText('Lv 80').style.color).toBe('rgb(64, 200, 160)'); // teal
  });

  it('colors the awareness chip by investment', () => {
    // Scope to the summary chip — `A0` also appears as an edit-body button.
    const { container } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ awareness: 0 })} />,
    );
    const chips = container.querySelectorAll<HTMLElement>('.game-card-static-stats .stat-chip');
    const awarenessChip = chips[1]; // [0] = Lv, [1] = A
    expect(awarenessChip).toHaveTextContent('A0');
    expect(awarenessChip.style.color).toBe('rgb(138, 96, 80)'); // rust at A0
  });

  it('drives the level slider fill from the investment gradient via the canonical class', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ level: 1 })} />);
    await user.click(screen.getByTitle('Edit'));
    const sliders = screen.getAllByRole('slider');
    const levelSlider = sliders.find((s) => s.getAttribute('name') === 'level-ann-takamaki')!;
    expect(levelSlider).toHaveClass('level-slider');
    expect(levelSlider.style.getPropertyValue('--slider-fill-color')).toBe('rgb(138, 96, 80)');
  });

  // --- Edit body ---

  it('level slider is bounded 1–80 and reports changes', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    const sliders = screen.getAllByRole('slider');
    const levelSlider = sliders.find((s) => s.getAttribute('name') === 'level-ann-takamaki')!;
    expect(levelSlider).toHaveAttribute('min', '1');
    expect(levelSlider).toHaveAttribute('max', '80');
    fireEvent.change(levelSlider, { target: { value: '72' } });
    expect(defaultProps.onUpdateLevel).toHaveBeenCalledWith('ann-takamaki', 72);
  });

  // --- Level cap (Mindscape Core) ---

  const openLevel = async (thief: P5xTrackedThief) => {
    const user = userEvent.setup();
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    await user.click(screen.getByTitle('Edit'));
    const slider = screen
      .getAllByRole('slider')
      .find((s) => s.getAttribute('name') === 'level-ann-takamaki')!;
    const section = Array.from(container.querySelectorAll('.progress-section')).find(
      (el) => el.querySelector('.section-header span')?.textContent === 'Level',
    )!;
    return { slider, value: section.querySelector('.section-value')! };
  };

  it('reads the level against the Core-raised cap without a warning', async () => {
    const { slider, value } = await openLevel(
      makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 2, level: 85 }),
    );
    expect(value.textContent).toBe('85 / 90');
    expect(value.querySelector('.level-over-cap')).toBeNull();
    expect(slider).toHaveAttribute('max', '90');
  });

  it('flags a level above the cap and widens the slider to keep it', async () => {
    const { slider, value } = await openLevel(makeThief({ level: 95 }));
    expect(value.textContent).toBe('95 / 80 ⚠');
    expect(value.querySelector('.level-over-cap')).toHaveAttribute(
      'title',
      'Above the level cap of 80',
    );
    expect(slider).toHaveAttribute('max', '95');
    expect(slider).toHaveValue('95');
  });

  it('colors the Lv chip against the Core-raised cap', () => {
    const thief = makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 3, level: 90 });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    const expected = getProgressStyle(90, 1, 100);
    const chip = screen.getByText('Lv 90');
    expect(chip.style.color).toBe(expected.color);
    // At cap 80, level 80 is teal; at cap 100, level 90 is not yet the top of the ramp.
    expect(chip.style.color).not.toBe(getProgressStyle(80, 1, 80).color);
  });

  it('ignores stored Core progress for an ineligible thief', async () => {
    const { slider, value } = await openLevel(
      makeThief({ hasMindscapeCore: false, mindscapeCoreProgress: 3, level: 60 }),
    );
    expect(value.textContent).toBe('60 / 80');
    expect(slider).toHaveAttribute('max', '80');
  });

  // --- Mindscape Core section + chip ---

  it('renders the Mindscape Core section below Mindscape only for an eligible thief', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ hasMindscapeCore: true })} />,
    );
    await user.click(screen.getByTitle('Edit'));
    const labels = () =>
      Array.from(
        container.querySelectorAll('.progress-section > .section-header > span:first-child'),
      ).map((el) => el.textContent);
    expect(labels().indexOf('Mindscape Core')).toBe(labels().indexOf('Mindscape') + 1);
    const stages = [
      ['Unlock', 'Strengthen Mindscape'],
      ['Cap 1', 'Increase Level Cap 1'],
      ['Cap 2', 'Increase Level Cap 2'],
      ['Attr 1', 'Enhance Attribute 1'],
      ['Attr 2', 'Enhance Attribute 2'],
    ];
    for (const [label, name] of stages) {
      expect(screen.getByRole('button', { name })).toHaveTextContent(label);
    }
    // Only the five released stages: the game's Add Skill stages are not shown.
    expect(container.querySelectorAll('.mindscape-core-row button')).toHaveLength(stages.length);
    expect(screen.queryByRole('button', { name: /add skill/i })).not.toBeInTheDocument();

    rerender(<ThiefCard {...defaultProps} thief={makeThief({ hasMindscapeCore: false })} />);
    expect(labels()).not.toContain('Mindscape Core');
  });

  it('selecting a Core stage reports its value; deselecting reports 0', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ hasMindscapeCore: true })} />,
    );
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: 'Increase Level Cap 2' }));
    expect(defaultProps.onUpdateMindscapeCoreProgress).toHaveBeenCalledWith('ann-takamaki', 3);

    rerender(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 3 })}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Increase Level Cap 2' }));
    expect(defaultProps.onUpdateMindscapeCoreProgress).toHaveBeenLastCalledWith('ann-takamaki', 0);
  });

  it('Core section value reads the active short label, or the em-dash at 0', async () => {
    const user = userEvent.setup();
    const sectionValue = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.progress-section'))
        .find((el) => el.querySelector('.section-header span')?.textContent === 'Mindscape Core')!
        .querySelector('.section-value')!.textContent;
    const { container, rerender } = render(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 3 })}
      />,
    );
    await user.click(screen.getByTitle('Edit'));
    expect(sectionValue(container)).toBe('Cap 2');

    rerender(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 0 })}
      />,
    );
    expect(sectionValue(container)).toBe('—');
  });

  it('colors the Core chip by stage on the 0–5 ramp', () => {
    render(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 2 })}
      />,
    );
    const expected = getProgressStyle(2, 0, 5);
    const chip = screen.getByText('Core 2');
    expect(chip.style.color).toBe(expected.color);
    expect(chip.style.borderColor).toBe(expected.borderColor);
  });

  it('Core chip shows the stage number, a check at 5, and nothing at 0 or when ineligible', () => {
    const { rerender } = render(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 2 })}
      />,
    );
    expect(screen.getByText('Core 2')).toBeInTheDocument();

    rerender(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 5 })}
      />,
    );
    expect(screen.getByText('Core ✓')).toBeInTheDocument();

    rerender(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: true, mindscapeCoreProgress: 0 })}
      />,
    );
    expect(screen.queryByText(/^Core/)).not.toBeInTheDocument();

    rerender(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ hasMindscapeCore: false, mindscapeCoreProgress: 4 })}
      />,
    );
    expect(screen.queryByText(/^Core/)).not.toBeInTheDocument();
  });

  it('renders all seven awareness buttons A0–A6 and reports selection', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    for (let a = 0; a <= 6; a++) {
      expect(screen.getByRole('button', { name: `A${a}` })).toBeInTheDocument();
    }
    await user.click(screen.getByRole('button', { name: 'A6' }));
    expect(defaultProps.onUpdateAwareness).toHaveBeenCalledWith('ann-takamaki', 6);
  });

  // --- Skill progress ---

  it('shows no skill chip when untouched', () => {
    const { container } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 0 })} />,
    );
    expect(screen.queryByAltText('Everlasting Incense')).not.toBeInTheDocument();
    expect(screen.queryByText('Skills ✓')).not.toBeInTheDocument();
    // Lv + A + weapon chips in the summary (weapon chip always present)
    expect(container.querySelectorAll('.game-card-static-stats .stat-chip')).toHaveLength(3);
  });

  it('shows the rose-gated chip only in the leveled-but-not-maxed state', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 1 })} />);
    expect(screen.getByAltText('Everlasting Incense')).toBeInTheDocument();
    expect(screen.getByAltText('Everlasting Incense').parentElement).toHaveTextContent(/^Gated$/);
    expect(screen.queryByText('Skills ✓')).not.toBeInTheDocument();
  });

  it('shows the maxed chip and no rose-gated chip when rose maxed', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 2 })} />);
    expect(screen.getByText('Skills ✓')).toBeInTheDocument();
    expect(screen.queryByAltText('Everlasting Incense')).not.toBeInTheDocument();
  });

  it('selecting Lv8 reports progress 1 via onUpdateSkillProgress', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByText('Lv8'));
    expect(defaultProps.onUpdateSkillProgress).toHaveBeenCalledWith('ann-takamaki', 1);
  });

  it('selecting Rose Lv10 reports progress 2 via onUpdateSkillProgress', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 1 })} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByText('Rose Lv10'));
    expect(defaultProps.onUpdateSkillProgress).toHaveBeenCalledWith('ann-takamaki', 2);
  });

  it('deselecting the active skill milestone reports progress 0', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 2 })} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByText('Rose Lv10'));
    expect(defaultProps.onUpdateSkillProgress).toHaveBeenCalledWith('ann-takamaki', 0);
  });

  it('skills section value reflects the milestone state', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 1 })} />,
    );
    await user.click(screen.getByTitle('Edit'));
    expect(screen.getByText('Rose-gated', { selector: '.section-value' })).toBeInTheDocument();
    rerender(<ThiefCard {...defaultProps} thief={makeThief({ skillProgress: 2 })} />);
    expect(screen.getByText('Maxed', { selector: '.section-value' })).toBeInTheDocument();
  });

  // --- Mental Image ---

  it('shows MS ✓ chip when the whole tree is maxed', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 3 })} />);
    expect(screen.getByText('MS ✓')).toBeInTheDocument();
    expect(screen.queryByAltText('Venus Gem')).not.toBeInTheDocument();
  });

  it('shows the Venus Gem Gated chip when Inner waits on the Venus Gem', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 2 })} />);
    expect(screen.getByAltText('Venus Gem')).toBeInTheDocument();
    expect(screen.getByAltText('Venus Gem').parentElement).toHaveTextContent(/^Gated$/);
    expect(screen.queryByText('MS ✓')).not.toBeInTheDocument();
    expect(screen.queryByText('MS O')).not.toBeInTheDocument();
  });

  it('shows MS O chip when only the Outer half is maxed', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 1 })} />);
    expect(screen.getByText('MS O')).toBeInTheDocument();
    expect(screen.queryByText('MS ✓')).not.toBeInTheDocument();
  });

  it('shows no MS chip when mindscape is not started', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 0 })} />);
    expect(screen.queryByText('MS ✓')).not.toBeInTheDocument();
    expect(screen.queryByText('MS O')).not.toBeInTheDocument();
    expect(screen.queryByAltText('Venus Gem')).not.toBeInTheDocument();
  });

  it('selecting Outer reports progress 1 via onUpdateMindscapeProgress', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByText('Outer'));
    expect(defaultProps.onUpdateMindscapeProgress).toHaveBeenCalledWith('ann-takamaki', 1);
  });

  it('selecting Inner reports progress 2 via onUpdateMindscapeProgress', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByText('Inner'));
    expect(defaultProps.onUpdateMindscapeProgress).toHaveBeenCalledWith('ann-takamaki', 2);
  });

  it('selecting Venus reports progress 3 via onUpdateMindscapeProgress', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: 'Venus — Venus Gem spent, whole tree' }));
    expect(defaultProps.onUpdateMindscapeProgress).toHaveBeenCalledWith('ann-takamaki', 3);
  });

  it('deselecting the active milestone reports progress 0', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 3 })} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: 'Venus — Venus Gem spent, whole tree' }));
    expect(defaultProps.onUpdateMindscapeProgress).toHaveBeenCalledWith('ann-takamaki', 0);
  });

  it('mindscape section value reflects the milestone state', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 1 })} />,
    );
    await user.click(screen.getByTitle('Edit'));
    expect(screen.getByText('Outer', { selector: '.section-value' })).toBeInTheDocument();
    rerender(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 2 })} />);
    expect(screen.getByText('Venus-gated', { selector: '.section-value' })).toBeInTheDocument();
    rerender(<ThiefCard {...defaultProps} thief={makeThief({ mindscapeProgress: 3 })} />);
    expect(screen.getByText('Maxed', { selector: '.section-value' })).toBeInTheDocument();
  });

  // --- Weapon ---

  it('always shows the weapon chip, at default 2★ for a fresh thief', () => {
    render(<ThiefCard {...defaultProps} thief={makeThief({ weaponRarity: 2, weaponForge: 0 })} />);
    expect(screen.getByText('⚔ 2★ F0')).toBeInTheDocument();
  });

  it('shows weapon chip at the tracked rarity', () => {
    render(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ weaponRarity: 5, weaponLevel: 60, weaponForge: 4 })}
      />,
    );
    expect(screen.getByText('⚔ 5★ F4')).toBeInTheDocument();
  });

  it('rarity cannot be deselected — clicking the active rarity keeps it set', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ weaponRarity: 2 })} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: '2★' }));
    expect(defaultProps.onUpdateWeaponRarity).toHaveBeenCalledWith('ann-takamaki', 2);
  });

  it('renders weapon rarity, level, and forge controls in edit mode', async () => {
    const user = userEvent.setup();
    render(
      <ThiefCard
        {...defaultProps}
        thief={makeThief({ weaponRarity: 4, weaponLevel: 30, weaponForge: 2 })}
      />,
    );
    await user.click(screen.getByTitle('Edit'));
    expect(screen.getByRole('button', { name: '2★' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5★' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'F0' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'F6' })).toBeInTheDocument();
    const sliders = screen.getAllByRole('slider');
    const weaponSlider = sliders.find(
      (s) => s.getAttribute('name') === 'weapon-level-ann-takamaki',
    );
    expect(weaponSlider).toHaveAttribute('min', '1');
    expect(weaponSlider).toHaveAttribute('max', '80');
  });

  it('weapon forge button reports change', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} thief={makeThief({ weaponRarity: 5, weaponForge: 0 })} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: 'F3' }));
    expect(defaultProps.onUpdateWeaponForge).toHaveBeenCalledWith('ann-takamaki', 3);
  });

  // --- Controls ---

  it('toggles favorite', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Favorite Phantom Thief'));
    expect(defaultProps.onToggleFavorite).toHaveBeenCalledWith('ann-takamaki', true);
  });

  it('calls onRemove with the thief id', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Remove Phantom Thief'));
    await user.click(screen.getByTitle('Confirm remove Phantom Thief'));
    expect(defaultProps.onRemove).toHaveBeenCalledWith('ann-takamaki', expect.anything());
  });

  // --- Revelation summary chip ---

  it('shows no revelation chip and a Persona-only summary line when all slots are empty', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    expect(screen.queryByText(/^Rev /)).toBeNull();
    expect(container.querySelector('.rev-set-summary')).toBeNull();
    expect(container.querySelector('.summary-divider')).toBeNull();
    expect(container.querySelector('.game-card-static-line')).toHaveTextContent('Carmen');
  });

  it('shows a Rev n/5 count chip and the set summary on the line when a bonus is active', () => {
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    // Count chip in the summary row — width independent of set names.
    expect(screen.getByText('Rev 2/5')).toBeInTheDocument();
    // Set names live on the summaryLine, not on a chip.
    expect(container.querySelector('.rev-set-summary')).toHaveTextContent('Strife 2pc');
    expect(container.querySelector('.summary-divider')).toBeInTheDocument();
  });

  it('shows the count chip but no set summary when cards are equipped without an active bonus', () => {
    // A single lone card forms no 2pc bonus and no Space set: chip shown, line Persona-only.
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: null,
        star: null,
        sky: null,
        space: null,
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    expect(screen.getByText('Rev 1/5')).toBeInTheDocument();
    expect(container.querySelector('.rev-set-summary')).toBeNull();
    expect(container.querySelector('.summary-divider')).toBeNull();
    expect(container.querySelector('.game-card-static-line')).toHaveTextContent('Carmen');
  });

  it('renders the set summary distinct from the Persona name (score color, non-italic, divided)', () => {
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    const setSummary = container.querySelector<HTMLElement>('.rev-set-summary')!;
    const persona = container.querySelector<HTMLElement>('.persona-line')!;
    // Set summary carries the revelation gradient color inline; Persona line does not.
    const expected = getProgressStyle(2, 0, 4); // no prefs → piece-count fallback, pieces = 2
    expect(setSummary.style.color).toBe(expected.color);
    expect(persona.style.color).toBe('');
    expect(persona).toHaveTextContent('Carmen');
  });

  it('leads with the Space set, then Heavens (space-first consolidation)', () => {
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: { setId: 'strife', mainStat: 'hp-pct', subStats: [] },
        sky: { setId: 'strife', mainStat: 'speed', subStats: [] },
        space: { setId: 'meditation', mainStat: null, subStats: [] },
      },
    });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    expect(screen.getAllByText('Meditation · Strife 4pc').length).toBeGreaterThanOrEqual(1);
  });

  it('shows every active set for a 2pc+2pc split (lossless, name-ordered)', () => {
    const thief = makeThief({
      revelations: {
        sun: { setId: 'power', mainStat: 'hp', subStats: [] },
        moon: { setId: 'power', mainStat: 'attack-pct', subStats: [] },
        star: { setId: 'peace', mainStat: 'hp-pct', subStats: [] },
        sky: { setId: 'peace', mainStat: 'speed', subStats: [] },
        space: null,
      },
    });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    expect(screen.getAllByText('Peace 2pc · Power 2pc').length).toBeGreaterThanOrEqual(1);
  });

  it('renders a five-cell slot grid, space-first, with active cells for equipped slots', async () => {
    const user = userEvent.setup();
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: null,
        star: null,
        sky: null,
        space: { setId: 'meditation', mainStat: null, subStats: [] },
      },
    });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    await user.click(screen.getByTitle('Edit'));
    const grid = document.querySelector('.equip-slot-grid.p5x-rev-grid');
    expect(grid).not.toBeNull();
    const cells = Array.from(grid!.querySelectorAll('.equip-slot-cell'));
    expect(cells).toHaveLength(5);
    // Space-first order matches the modal's slot order.
    expect(cells.map((c) => c.getAttribute('title'))).toEqual([
      'Space',
      'Sun',
      'Moon',
      'Star',
      'Sky',
    ]);
    expect(cells[0]).toHaveClass('active');
    expect(cells[1]).toHaveClass('active');
    expect(cells[2]).not.toHaveClass('active');
    // No text readout or Edit Revelations button remains.
    expect(document.querySelector('.rev-set-readout')).toBeNull();
    expect(screen.queryByText('Edit Revelations')).toBeNull();
  });

  it('edit Revelations section shows — and all cells inactive when no card is equipped', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />); // default thief: all slots null
    await user.click(screen.getByTitle('Edit'));
    const revSection = Array.from(document.querySelectorAll('.progress-section')).find(
      (s) => s.querySelector('.section-header span')?.textContent === 'Revelations',
    );
    expect(revSection).toBeTruthy();
    expect(revSection!.querySelector('.section-value')?.textContent).toBe('—');
    expect(revSection!.querySelectorAll('.equip-slot-cell.active')).toHaveLength(0);
    expect(revSection!.querySelectorAll('.equip-slot-cell')).toHaveLength(5);
  });

  it('calls onOpenRevelations with the clicked slot', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByTitle('Star'));
    expect(defaultProps.onOpenRevelations).toHaveBeenCalledWith('ann-takamaki', 'star');
  });

  it('renders a Target Build readout when revelation preferences are set', async () => {
    const user = userEvent.setup();
    const thief = makeThief({
      revelationPreferences: {
        heavensSetId: 'strife',
        spaceSetId: null,
        mainStats: {
          moon: [{ stat: 'attack-pct', operator: '>', orderIndex: 0 }],
          star: [],
          sky: [],
        },
        subStats: [{ stat: 'crit-rate', operator: null, orderIndex: 0 }],
        comments: 'Crit build',
      },
    });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    await user.click(screen.getByTitle('Edit'));
    const readout = document.querySelector('.build-prefs-display');
    expect(readout).not.toBeNull();
    expect(readout!.textContent).toContain('Sets');
    expect(readout!.textContent).toContain('Moon');
    expect(readout!.textContent).toContain('Subs');
    expect(readout!.textContent).toContain('Crit build');
    // Stat ids render as in-game labels.
    expect(readout!.textContent).toContain('Attack%');
  });

  it('renders no Target Build readout with default (empty) preferences', async () => {
    const user = userEvent.setup();
    render(<ThiefCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    expect(document.querySelector('.build-prefs-display')).toBeNull();
  });

  it('renders the revelation chip as a fixed-width count with no width-cap class', () => {
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    const revChip = screen.getByText('Rev 2/5');
    expect(revChip).toHaveClass('stat-chip');
    // The old variable-width chip class is gone — the count chip needs no cap.
    expect(container.querySelector('.p5x-revelation-chip')).toBeNull();
  });

  // --- Fixed-height reserve + chip ordering ---

  it('opts the card into the fixed-height summary reserve', () => {
    const { container } = render(<ThiefCard {...defaultProps} />);
    expect(container.querySelector('.game-card')).toHaveClass('reserve-summary-rows');
  });

  it('orders summary chips Level → Awareness → Weapon → Mindscape → Core → Revelations → Skills', () => {
    const thief = makeThief({
      hasMindscapeCore: true,
      weaponRarity: 5,
      weaponForge: 3,
      mindscapeProgress: 3,
      mindscapeCoreProgress: 2,
      skillProgress: 2,
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: { setId: 'strife', mainStat: 'hp-pct', subStats: [] },
        sky: { setId: 'strife', mainStat: 'speed', subStats: [] },
        space: { setId: 'meditation', mainStat: null, subStats: [] },
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    const labels = Array.from(container.querySelectorAll('.game-card-static-stats .stat-chip')).map(
      (c) => c.textContent,
    );
    expect(labels).toEqual(['Lv 45', 'A3', '⚔ 5★ F3', 'MS ✓', 'Core 2', 'Rev 5/5', 'Skills ✓']);
  });

  // --- Revelation match-score badge + chip color ---

  const scoredThief = () =>
    makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
      revelationPreferences: {
        heavensSetId: 'strife',
        spaceSetId: null,
        mainStats: {
          moon: [{ stat: 'attack-pct', operator: null, orderIndex: 0 }],
          star: [],
          sky: [],
        },
        subStats: [],
        comments: '',
      },
    });

  it('renders a header score badge with a grade class when prefs + cards yield a score', () => {
    const thief = scoredThief();
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    const badge = container.querySelector('.score-badge');
    expect(badge).not.toBeNull();
    expect(badge!.querySelector('.score-badge-value')!.textContent).toMatch(/^\d+$/);
    expect(badge!.className).toMatch(/grade-[sabcd]/);
  });

  it('renders no score badge when the score is insufficient data (no prefs / no cards)', () => {
    // default thief: cards present would still be -1 without prefs; here no cards + no prefs
    const { container: noData } = render(<ThiefCard {...defaultProps} />);
    expect(noData.querySelector('.score-badge')).toBeNull();

    // cards equipped but no preferences → still -1 → no badge
    const cardsNoPrefs = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
    });
    const { container } = render(<ThiefCard {...defaultProps} thief={cardsNoPrefs} />);
    expect(container.querySelector('.score-badge')).toBeNull();
  });

  it('shows completion only when preferences are set and no card is equipped', () => {
    const thief = {
      ...scoredThief(),
      revelations: { sun: null, moon: null, star: null, sky: null, space: null },
    };
    const { container } = render(<ThiefCard {...defaultProps} thief={thief} />);
    expect(container.querySelector('.build-readout')).toHaveTextContent(/^Complete\d+%$/);
  });

  it('colors the revelation count chip by the match score when scored', () => {
    const thief = scoredThief();
    render(<ThiefCard {...defaultProps} thief={thief} />);
    const chip = screen.getByText('Rev 2/5');
    const expected = getProgressStyle(calculateRevelationScore(thief), 0, 100);
    expect(chip.style.color).toBe(expected.color);
    expect(chip.style.borderColor).toBe(expected.borderColor);
  });

  it('falls back to the piece-count color for the revelation chip when unscored (-1)', () => {
    // Active Strife 2pc bonus but no preferences → score -1 → piece-count gradient (pieces = 2).
    const thief = makeThief({
      revelations: {
        sun: { setId: 'strife', mainStat: 'hp', subStats: [] },
        moon: { setId: 'strife', mainStat: 'attack-pct', subStats: [] },
        star: null,
        sky: null,
        space: null,
      },
    });
    render(<ThiefCard {...defaultProps} thief={thief} />);
    const chip = screen.getByText('Rev 2/5');
    const expected = getProgressStyle(2, 0, 4);
    expect(chip.style.color).toBe(expected.color);
  });
});
