import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CompletionBreakdown } from '@/components/CompletionBreakdown';
import type { CompletionRow } from '@/utils/completion';

const row = (label: string, earned: number, possible: number, hasTarget = true): CompletionRow => ({
  id: label,
  label,
  earned,
  possible,
  hasTarget,
});

function show(parts: CompletionRow[], isOpen = true) {
  const onToggle = vi.fn();
  const percent = parts.reduce((sum, p) => sum + p.earned, 0);
  render(
    <CompletionBreakdown
      completion={{ percent, missingTargets: [], noTargetSet: false, parts }}
      isOpen={isOpen}
      onToggle={onToggle}
    />,
  );
  return onToggle;
}
const rows = () => screen.queryAllByRole('listitem').map((li) => li.textContent);

describe('CompletionBreakdown', () => {
  it('shows only the percentage while closed, and reports activation', () => {
    const onToggle = show([row('Level', 20, 20), row('Traces', 0, 80)], false);
    const toggle = screen.getByRole('button', { name: 'Complete 20%' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(rows()).toEqual([]);
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('lists the parts in order and marks the one with the most left', () => {
    show([row('Level', 20, 20), row('Traces', 0, 20), row('Relic score', 30, 37.5)]);
    expect(rows()).toEqual([
      'Level 20 / 20',
      'Traces Most to gain 0 / 20',
      'Relic score 30 / 37.5',
    ]);
    const toggle = screen.getByRole('button');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', screen.getByRole('list').id);
  });

  it('rounds points down', () => {
    show([row('Level', 19.97, 20), row('Skills', 200 / 9, 200 / 9)]);
    expect(rows()).toEqual(['Level Most to gain 19.9 / 20', 'Skills 22.2 / 22.2']);
  });

  it('marks the first of two equal gaps', () => {
    show([row('Level', 10, 20), row('Skills', 0, 10)]);
    expect(rows()).toEqual(['Level Most to gain 10 / 20', 'Skills 0 / 10']);
  });

  it('marks nothing on a finished build', () => {
    show([row('Level', 40, 40), row('Skills', 60, 60)]);
    expect(screen.queryByText('Most to gain')).toBeNull();
  });

  it('names an unset target', () => {
    show([row('Level', 0, 35), row('Weapon match', 0, 10, false)]);
    expect(rows()[1]).toBe('Weapon match No target 0 / 10');
  });
});
