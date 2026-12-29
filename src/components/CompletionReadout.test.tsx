import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CompletionReadout } from '@/components/CompletionReadout';
import { getProgressStyle } from '@/utils/progressGradient';

const show = (percent: number, missingTargets: string[] = []) =>
  render(<CompletionReadout completion={{ percent, missingTargets }} />);

describe('CompletionReadout', () => {
  it('shows a labelled percentage, rounded down, with no letter grade', () => {
    const { container } = show(99.8);
    expect(container).toHaveTextContent(/^Complete99%$/);
  });

  it('shows 100% when only floating-point error is missing', () => {
    show(99.99999999999999);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('colours the value by the investment gradient', () => {
    show(50);
    expect(screen.getByText('50%')).toHaveStyle({ color: getProgressStyle(50, 0, 100).color });
  });

  it('names only the missing targets on the marker', () => {
    show(50, ['relics']);
    const marker = screen.getByRole('note', { name: 'No target: relics' });
    expect(marker).toHaveTextContent('No target');
    expect(marker).toHaveAttribute('title', 'No target: relics');
  });

  it('shows no marker when every target is set', () => {
    show(50);
    expect(screen.queryByRole('note')).toBeNull();
  });
});
