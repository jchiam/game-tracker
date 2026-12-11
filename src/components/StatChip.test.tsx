import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatChip } from '@/components/StatChip';

describe('StatChip', () => {
  it('renders label with stat-chip class', () => {
    render(<StatChip label="Lv 42" />);
    const chip = screen.getByText('Lv 42');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveClass('stat-chip');
  });

  it('applies inline style', () => {
    render(<StatChip label="P5" style={{ color: '#d4af37', borderColor: '#d4af37' }} />);
    const chip = screen.getByText('P5');
    expect(chip).toHaveStyle({ color: '#d4af37', borderColor: '#d4af37' });
  });

  it('appends an optional className alongside the base class', () => {
    render(<StatChip label="Strife 4pc" className="p5x-revelation-chip" />);
    const chip = screen.getByText('Strife 4pc');
    expect(chip).toHaveClass('stat-chip');
    expect(chip).toHaveClass('p5x-revelation-chip');
  });

  it('leads the label with an icon whose alt text joins the accessible text', () => {
    const { container } = render(
      <StatChip label="Gated" icon={{ src: '/venus.webp', alt: 'Venus Gem' }} />,
    );
    const chip = container.querySelector('.stat-chip')!;
    const img = chip.firstElementChild!;
    expect(img.tagName).toBe('IMG');
    expect(img).toHaveClass('stat-chip-icon');
    expect(img).toHaveAttribute('src', '/venus.webp');
    expect(screen.getByAltText('Venus Gem')).toBe(img);
    expect(chip.textContent).toBe('Gated');
  });

  it('renders no image without an icon', () => {
    const { container } = render(<StatChip label="Lv 42" />);
    expect(container.querySelector('img')).toBeNull();
  });
});
