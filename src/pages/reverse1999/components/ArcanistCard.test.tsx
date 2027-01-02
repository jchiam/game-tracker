import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ArcanistCard } from '@/pages/reverse1999/components/ArcanistCard';
import { ALL_PSYCHUBES } from '@/data/reverse1999/psychubes';
import type { R1999TrackedArcanist } from '@/types';

// ImageKit is not configured in tests — getMugshotUrl returns the path unchanged.
function makeArcanist(overrides: Partial<R1999TrackedArcanist> = {}): R1999TrackedArcanist {
  return {
    id: 'arc-1',
    sourceId: 'arc-1',
    name: 'Regulus',
    afflatus: 'Star',
    damageType: 'Mental',
    imageUrl: '/assets/regulus.webp',
    hasEuphoria: false,
    dbId: 'db-1',
    isFavorited: false,
    level: 40,
    portraitLevel: 0,
    resonanceLevel: 0,
    euphoriaStage: 0,
    psychubeName: null,
    psychubeLevel: 1,
    psychubeAmplification: 1,
    psychubePreferences: [],
    ...overrides,
  };
}

const defaultProps = {
  onRemove: vi.fn(),
  onUpdateLevel: vi.fn(),
  onUpdatePortrait: vi.fn(),
  onUpdateResonance: vi.fn(),
  onUpdateEuphoriaStage: vi.fn(),
  onUpdatePsychube: vi.fn(),
  onUpdatePsychubeAmplification: vi.fn(),
  onUpdatePsychubePreferences: vi.fn(),
  onToggleFavorite: vi.fn(),
};

function openEditMode() {
  fireEvent.click(screen.getByTitle('Edit'));
}

describe('ArcanistCard', () => {
  it('shows completion in the header', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    const header = container.querySelector('.game-card-header')!;
    expect(header.querySelector('.build-readout')).toHaveTextContent(
      /^Complete\d+%No Psychube target$/,
    );
    expect(container.querySelector('.score-badge')).toBeNull();
  });

  it('lists its completion parts in the edit view', () => {
    const { container } = render(
      <ArcanistCard arcanist={makeArcanist({ hasEuphoria: true })} {...defaultProps} />,
    );
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /^Complete \d+%$/ }));
    const rows = [...container.querySelectorAll('.completion-breakdown-row')];
    expect(rows.map((row) => row.firstElementChild!.textContent)).toEqual([
      'Level',
      'Resonance',
      'Euphoria',
      'Psychube level',
      'Psychube match',
      'Psychube amplification',
    ]);
  });

  it('wears the temper edge in its completion colour', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    const card = container.querySelector<HTMLElement>('.game-card.has-temper-edge')!;
    const readout = container.querySelector<HTMLElement>('.build-readout-value')!;
    expect(card.style.getPropertyValue('--temper')).toBe(readout.style.color);
  });

  it('renders the arcanist name', () => {
    render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    expect(screen.getByText('Regulus')).toBeInTheDocument();
  });

  it('renders stat chips in static mode', () => {
    const { container } = render(
      <ArcanistCard arcanist={makeArcanist({ level: 55 })} {...defaultProps} />,
    );
    const statsRow = container.querySelector('.game-card-static-stats') as HTMLElement;
    expect(within(statsRow).getByText('Lv 55')).toBeInTheDocument();
    expect(within(statsRow).getByText('P0')).toBeInTheDocument();
    expect(within(statsRow).getByText('R0')).toBeInTheDocument();
    expect(within(statsRow).getByText('E0')).toBeInTheDocument();
  });

  it('renders "—" when no psychube is equipped', () => {
    const { container } = render(
      <ArcanistCard arcanist={makeArcanist({ psychubeName: null })} {...defaultProps} />,
    );
    expect(container.querySelector('.no-psychube')).toBeInTheDocument();
  });

  it('shows the edit toggle button', () => {
    render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    expect(screen.getByTitle('Edit')).toBeInTheDocument();
  });

  it('toggles to edit mode and shows done button', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    openEditMode();
    expect(screen.getByTitle('Done editing')).toBeInTheDocument();
    expect(container.querySelector('.game-card-body.is-editing')).toBeInTheDocument();
  });

  it('renders the current level value in edit body', () => {
    render(<ArcanistCard arcanist={makeArcanist({ level: 55 })} {...defaultProps} />);
    // The "55 / 60" label is in the edit body (always in DOM)
    expect(screen.getByText('55 / 60')).toBeInTheDocument();
  });

  it('renders afflatus badge', () => {
    render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    expect(screen.getByText('Star')).toBeInTheDocument();
  });

  it('renders damage type badge', () => {
    render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    expect(screen.getByText('Mental')).toBeInTheDocument();
  });

  it('shows unfavorite star when favorited', () => {
    render(<ArcanistCard arcanist={makeArcanist({ isFavorited: true })} {...defaultProps} />);
    expect(screen.getByTitle('Unfavorite Arcanist')).toBeInTheDocument();
  });

  it('shows favorite star when not favorited', () => {
    render(<ArcanistCard arcanist={makeArcanist({ isFavorited: false })} {...defaultProps} />);
    expect(screen.getByTitle('Favorite Arcanist')).toBeInTheDocument();
  });

  it('calls onToggleFavorite when favorite button is clicked', () => {
    const onToggleFavorite = vi.fn();
    render(
      <ArcanistCard
        arcanist={makeArcanist()}
        {...defaultProps}
        onToggleFavorite={onToggleFavorite}
      />,
    );
    fireEvent.click(screen.getByTitle('Favorite Arcanist'));
    expect(onToggleFavorite).toHaveBeenCalledWith('arc-1', true);
  });

  it('calls onRemove when remove button is clicked', () => {
    const onRemove = vi.fn();
    render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} onRemove={onRemove} />);
    fireEvent.click(screen.getByTitle('Remove Arcanist'));
    fireEvent.click(screen.getByTitle('Confirm remove Arcanist'));
    expect(onRemove).toHaveBeenCalledWith('arc-1', expect.any(Object));
  });

  it('calls onUpdateLevel when level slider changes', () => {
    const onUpdateLevel = vi.fn();
    render(
      <ArcanistCard arcanist={makeArcanist()} {...defaultProps} onUpdateLevel={onUpdateLevel} />,
    );
    fireEvent.change(screen.getByDisplayValue('40'), { target: { value: '60' } });
    expect(onUpdateLevel).toHaveBeenCalledWith('arc-1', 60);
  });

  it('renders all euphoria stage buttons', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    const euphoriaRow = container.querySelector('.euphoria-row') as HTMLElement;
    expect(within(euphoriaRow).getByText('E0')).toBeInTheDocument();
    expect(within(euphoriaRow).getByText('E4')).toBeInTheDocument();
  });

  it('marks the current euphoria stage as active', () => {
    const { container } = render(
      <ArcanistCard arcanist={makeArcanist({ euphoriaStage: 2 })} {...defaultProps} />,
    );
    const euphoriaRow = container.querySelector('.euphoria-row') as HTMLElement;
    expect(within(euphoriaRow).getByText('E2')).toHaveClass('active');
    expect(within(euphoriaRow).getByText('E1')).not.toHaveClass('active');
  });

  it('calls onUpdateEuphoriaStage when a euphoria button is clicked', () => {
    const onUpdateEuphoriaStage = vi.fn();
    const { container } = render(
      <ArcanistCard
        arcanist={makeArcanist()}
        {...defaultProps}
        onUpdateEuphoriaStage={onUpdateEuphoriaStage}
      />,
    );
    const euphoriaRow = container.querySelector('.euphoria-row') as HTMLElement;
    fireEvent.click(within(euphoriaRow).getByText('E3'));
    expect(onUpdateEuphoriaStage).toHaveBeenCalledWith('arc-1', 3);
  });

  // --- Preferred Psychubes ---

  it('renders Preferred Psychubes directly after Psychube', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    const labels = [
      ...container.querySelectorAll(
        '.game-card-edit-body-inner > .progress-section > .section-header > span:first-child',
      ),
    ].map((s) => s.textContent);
    expect(labels.slice(-2)).toEqual(['Psychube', 'Preferred Psychubes']);
  });

  it('offers every psychube for ranking', () => {
    const { container } = render(
      <ArcanistCard
        arcanist={makeArcanist({ psychubePreferences: [ALL_PSYCHUBES[0].name] })}
        {...defaultProps}
      />,
    );
    const options = container.querySelectorAll<HTMLOptionElement>(
      'select[name="psychube-pref-arc-1-0"] option',
    );
    expect([...options].map((o) => o.value)).toEqual(ALL_PSYCHUBES.map((p) => p.name));
  });

  it('adds and reorders preferred psychubes', () => {
    const onUpdatePsychubePreferences = vi.fn();
    const props = { ...defaultProps, onUpdatePsychubePreferences };
    const [first, second] = ALL_PSYCHUBES.map((p) => p.name);
    const { rerender } = render(<ArcanistCard arcanist={makeArcanist()} {...props} />);
    fireEvent.click(screen.getByText('+ Add Psychube'));
    expect(onUpdatePsychubePreferences).toHaveBeenLastCalledWith('arc-1', [first]);

    rerender(
      <ArcanistCard arcanist={makeArcanist({ psychubePreferences: [first, second] })} {...props} />,
    );
    fireEvent.click(screen.getAllByLabelText('Move down')[0]);
    expect(onUpdatePsychubePreferences).toHaveBeenLastCalledWith('arc-1', [second, first]);
  });

  it.each([
    ['#2', ['Gluttony', 'Hopscotch']],
    ['Off-build', ['Gluttony']],
  ])('shows the %s match badge on the psychube line', (label, psychubePreferences) => {
    const { container } = render(
      <ArcanistCard
        arcanist={makeArcanist({ psychubeName: 'Hopscotch', psychubePreferences })}
        {...defaultProps}
      />,
    );
    const line = container.querySelector('.game-card-static-line')!;
    expect(line.querySelector('.pref-match-badge')).toHaveTextContent(label);
  });

  it.each([
    ['no psychube is equipped', { psychubeName: null, psychubePreferences: ['Hopscotch'] }],
    ['no psychube is preferred', { psychubeName: 'Hopscotch', psychubePreferences: [] }],
  ])('shows no match badge when %s', (_when, overrides) => {
    const { container } = render(
      <ArcanistCard arcanist={makeArcanist(overrides)} {...defaultProps} />,
    );
    expect(container.querySelector('.pref-match-badge')).not.toBeInTheDocument();
  });

  // --- Image loading states ---

  it('shows the loading spinner before the image loads', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    expect(container.querySelector('.game-card-image-spinner')).toBeInTheDocument();
  });

  it('hides the loading spinner after the image loads successfully', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    fireEvent.load(screen.getByAltText('Regulus'));
    expect(container.querySelector('.game-card-image-spinner')).not.toBeInTheDocument();
  });

  it('hides the loading spinner and falls back to ui-avatars when the image fails to load', () => {
    const { container } = render(<ArcanistCard arcanist={makeArcanist()} {...defaultProps} />);
    const img = screen.getByAltText('Regulus');
    fireEvent.error(img);
    expect(container.querySelector('.game-card-image-spinner')).not.toBeInTheDocument();
    expect(img).toHaveAttribute('src', expect.stringContaining('ui-avatars.com'));
  });
});
