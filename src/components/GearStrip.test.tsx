import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PieceRating } from '@/utils/scoring';
import { GearStrip } from './GearStrip';

const rating = (slot: string, over: Partial<PieceRating<string>> = {}): PieceRating<string> => ({
  slot,
  isEmpty: false,
  grade: 'A',
  gap: 1,
  farmRank: null,
  ...over,
});

const ratings = [
  rating('Head'),
  rating('Body', { grade: 'C', farmRank: 2 }),
  rating('Sphere', { isEmpty: true, grade: '', farmRank: 1 }),
  rating('Rope', { grade: '' }),
];

describe('GearStrip', () => {
  it('names each slot with its grade or state and its farm mark', () => {
    render(<GearStrip ratings={ratings} slotLabel={String} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Head, grade A',
      'Body, grade C, farm second',
      'Sphere, empty, farm first',
      'Rope, not graded',
    ]);
    expect(screen.getByText('Farm 1st')).toBeInTheDocument();
    expect(screen.getByText('Farm 2nd')).toBeInTheDocument();
    expect(screen.getByText('How well each piece matches your target')).toBeInTheDocument();
  });

  it('puts slots in labelled groups', () => {
    render(
      <GearStrip
        ratings={ratings}
        slotLabel={String}
        groups={[
          { label: 'Relics', slots: ['Head', 'Body'] },
          { label: 'Planar', slots: ['Sphere', 'Rope'] },
        ]}
      />,
    );
    const planar = within(screen.getByRole('list', { name: 'Planar' }));
    expect(planar.getAllByRole('button')).toHaveLength(2);
    expect(planar.getByRole('button', { name: /^Sphere/ })).toBeInTheDocument();
  });

  it('asks for a target instead of grades when none is set', () => {
    render(<GearStrip ratings={null} slotLabel={String} />);
    expect(screen.getByText(/No target set/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  describe('jump', () => {
    const original = Element.prototype.scrollIntoView;
    afterEach(() => {
      Element.prototype.scrollIntoView = original;
    });

    it.each(['{Enter}', ' '])(
      'scrolls to the slot card and focuses its header (%s)',
      async (key) => {
        const user = userEvent.setup();
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        render(
          <div className="modal-content">
            <GearStrip ratings={ratings} slotLabel={String} />
            <div className="equip-slot-card" data-slot="Body">
              <div className="equip-slot-header" tabIndex={-1}>
                Body header
              </div>
            </div>
          </div>,
        );
        screen.getByRole('button', { name: /^Body/ }).focus();
        await user.keyboard(key);
        expect((scroll.mock.contexts[0] as HTMLElement).dataset.slot).toBe('Body');
        expect(screen.getByText('Body header')).toHaveFocus();
      },
    );
  });
});
