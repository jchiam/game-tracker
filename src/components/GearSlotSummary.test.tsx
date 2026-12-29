import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { PieceRating } from '@/utils/scoring';
import { GearSlotSummary } from './GearSlotSummary';

const rating = (over: Partial<PieceRating<string>> = {}): PieceRating<string> => ({
  slot: 'body',
  isEmpty: false,
  grade: 'C',
  gap: 10,
  farmRank: null,
  ...over,
});

const renderSummary = (over?: Partial<PieceRating<string>>) =>
  render(
    <GearSlotSummary
      label="Body"
      rating={rating(over)}
      setLabel={(id) => `Set ${id}`}
      statLabel={(id) => id.toUpperCase()}
    />,
  );
const lines = () => screen.queryAllByRole('listitem').map((li) => li.textContent);
const states = () =>
  screen
    .queryAllByRole('listitem')
    .map((li) => li.querySelector('[role="img"]')!.getAttribute('aria-label'));

describe('GearSlotSummary', () => {
  it('shows only the slot name without a rating', () => {
    const { container } = render(<GearSlotSummary label="Body" setLabel={String} />);
    expect(container).toHaveTextContent(/^Body$/);
  });

  it('shows the grade and farm mark in the header', () => {
    renderSummary({ farmRank: 1 });
    expect(screen.getByRole('img', { name: 'Grade C' })).toBeInTheDocument();
    expect(screen.getByText('Farm first')).toBeInTheDocument();
  });

  it('reads Empty instead of a grade for an empty slot', () => {
    renderSummary({ isEmpty: true, grade: '', farmRank: 2 });
    expect(screen.getByText('Empty')).toBeInTheDocument();
    expect(screen.getByText('Farm second')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Grade/ })).not.toBeInTheDocument();
  });

  it('says what is right and what to look for, with text for each state', () => {
    renderSummary({
      set: { state: 'wrong', equipped: ['z'], wanted: ['x', 'y'] },
      main: { state: 'right', equipped: ['spd'], wanted: [] },
      sub: { state: 'partly', met: 1, total: 3, missing: ['hp', 'atk'], alsoCounts: [] },
    });
    expect(lines()).toEqual([
      '✗ Set want Set x or Set y',
      '✓ Main SPD',
      '~ Subs 1 of 3, missing HP, ATK',
    ]);
    expect(states()).toEqual(['Wrong', 'Right', 'Partly right']);
  });

  it('leaves out criteria that are not judged', () => {
    renderSummary({ main: { state: 'right', equipped: ['spd'], wanted: [] } });
    expect(lines()).toEqual(['✓ Main SPD']);
  });

  it.each([
    [{ met: 4, total: 4, missing: [], alsoCounts: [] }, '4 of 4'],
    [{ met: 3, total: 4, missing: ['a', 'b'], alsoCounts: [] }, '3 of 4, needs 1 of A, B'],
    [{ met: 1, total: 1, missing: [], alsoCounts: ['atk'] }, '1 of 1, ATK also counts'],
    [{ met: 1, total: 1, missing: [], alsoCounts: ['a', 'b'] }, '1 of 1, A, B also count'],
    [{ met: 0, total: 0, missing: [], alsoCounts: ['dmg'] }, 'DMG also counts'],
  ])('writes the substat line %#', (sub, text) => {
    renderSummary({ sub: { state: 'partly', ...sub } });
    expect(lines()).toEqual([`~ Subs ${text}`]);
  });
});
