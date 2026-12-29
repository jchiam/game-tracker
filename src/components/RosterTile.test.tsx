import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RosterTile } from '@/components/RosterTile';
import { getProgressStyle } from '@/utils/progressGradient';

const ladder = { kind: 'ladder', id: 'traces', label: 'Traces' } as const;

describe('RosterTile', () => {
  it('shows portrait, name, level, ladder, and the grade for a scored entity', () => {
    const { container } = render(
      <RosterTile
        name="Acheron"
        imageUrl="/face.webp"
        level={80}
        ladder={ladder}
        score={55}
        onOpen={vi.fn()}
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute('src', '/face.webp');
    expect(screen.getByText('Acheron')).toBeInTheDocument();
    expect(screen.getByText('Lv80')).toBeInTheDocument();
    expect(screen.getByText('Traces')).toBeInTheDocument();
    expect(screen.getByText('Gear').parentElement).toHaveClass('roster-tile-grade', 'grade-b');
    expect(screen.getByRole('button')).toHaveAccessibleName(
      'Acheron, Level 80, Traces, gear grade B',
    );
  });

  it.each([
    ['with a gear score', 95],
    ['without a gear score', undefined],
  ])('wears the temper edge in its completion colour %s', (_, score) => {
    const { container } = render(
      <RosterTile
        name="Vertin"
        imageUrl="/v.webp"
        level={60}
        ladder={ladder}
        score={score}
        completion={45}
        onOpen={vi.fn()}
      />,
    );
    const tile = screen.getByRole('button');
    const { color } = getProgressStyle(45, 0, 100);
    expect(tile).toHaveClass('has-temper-edge');
    expect(tile.style.getPropertyValue('--temper')).toBe(color);
    expect(container.querySelector('.roster-tile-completion')).toHaveStyle({ color });
  });

  it('shows completion, rounded down, in the tile and its accessible name', () => {
    const { container } = render(
      <RosterTile
        name="Acheron"
        imageUrl="/face.webp"
        level={80}
        ladder={ladder}
        score={55}
        completion={99.8}
        onOpen={vi.fn()}
      />,
    );
    expect(container.querySelector('.roster-tile-completion')).toHaveTextContent('99%');
    expect(screen.getByRole('button')).toHaveAccessibleName(
      'Acheron, Level 80, 99% complete, Traces, gear grade B',
    );
  });

  it('shows completion without a grade for an unscored entity', () => {
    const { container } = render(
      <RosterTile
        name="Vertin"
        imageUrl="/v.webp"
        level={60}
        ladder={ladder}
        completion={0}
        onOpen={vi.fn()}
      />,
    );
    expect(container.querySelector('.roster-tile-completion')).toHaveTextContent('0%');
    expect(container.querySelector('.roster-tile-grade')).toBeNull();
  });

  it('shows no grade for the insufficient-data sentinel', () => {
    const { container } = render(
      <RosterTile
        name="X"
        imageUrl="/x.webp"
        level={1}
        ladder={ladder}
        score={-1}
        onOpen={vi.fn()}
      />,
    );
    expect(container.querySelector('.roster-tile-grade')).toBeNull();
  });

  it('shows Built when every ladder is closed', () => {
    render(
      <RosterTile
        name="X"
        imageUrl="/x.webp"
        level={80}
        ladder={{ kind: 'built' }}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByText('Built ✓')).toBeInTheDocument();
  });

  it('shows the gate item icon of a gated ladder', () => {
    render(
      <RosterTile
        name="X"
        imageUrl="/x.webp"
        level={60}
        ladder={{
          kind: 'ladder',
          id: 'skills',
          label: 'Skills gated',
          icon: { src: '/pass.webp', alt: 'Hamster Cage Pass' },
        }}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByAltText('Hamster Cage Pass')).toHaveAttribute('src', '/pass.webp');
  });

  it('opens on click and on Enter, and has no other control', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<RosterTile name="X" imageUrl="/x.webp" level={80} ladder={ladder} onOpen={onOpen} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await user.click(screen.getByRole('button'));
    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('dims a held tile and keeps its reason as a tooltip', () => {
    render(
      <RosterTile
        name="X"
        imageUrl="/x.webp"
        level={80}
        ladder={ladder}
        heldReason="no longer matches Traces"
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByRole('button')).toHaveClass('is-held');
    expect(screen.getByRole('button')).toHaveAttribute('title', 'no longer matches Traces');
  });

  it('marks an exiting tile', () => {
    render(
      <RosterTile
        name="X"
        imageUrl="/x.webp"
        level={80}
        ladder={ladder}
        isExiting
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByRole('button')).toHaveClass('is-exiting');
  });
});
