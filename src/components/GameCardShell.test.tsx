import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AUTO_EDIT_DELAY_MS, GameCardShell } from '@/components/GameCardShell';
import { getProgressStyle } from '@/utils/progressGradient';
import { REMOVE_CONFIRM_MS } from '@/config/roster';

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => `https://ik.imagekit.io/test${path}`,
}));

const defaultProps = {
  name: 'Test Entity',
  imageUrl: '/assets/test.webp',
  entityNoun: 'Character',
  isFavorited: false,
  onToggleFavorite: vi.fn(),
  onRemove: vi.fn(),
  badges: <span>badge-slot</span>,
  summaryStats: <span>stats-slot</span>,
  summaryLine: <span>line-slot</span>,
  editBody: <span>edit-slot</span>,
};

describe('GameCardShell', () => {
  it('renders the name as the card title and image alt', () => {
    render(<GameCardShell {...defaultProps} />);
    expect(screen.getByRole('heading', { name: 'Test Entity' })).toBeInTheDocument();
    expect(screen.getByAltText('Test Entity')).toBeInTheDocument();
  });

  it('resolves the image via ImageKit', () => {
    render(<GameCardShell {...defaultProps} />);
    expect(screen.getByAltText('Test Entity')).toHaveAttribute(
      'src',
      expect.stringContaining('ik.imagekit.io'),
    );
  });

  it('resolves the image via a custom resolveImage override', () => {
    render(<GameCardShell {...defaultProps} resolveImage={(url) => `https://custom.cdn${url}`} />);
    expect(screen.getByAltText('Test Entity')).toHaveAttribute(
      'src',
      expect.stringContaining('custom.cdn'),
    );
  });

  it('renders all slots in their structural containers', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    expect(container.querySelector('.game-card-badges')).toHaveTextContent('badge-slot');
    expect(container.querySelector('.game-card-static-stats')).toHaveTextContent('stats-slot');
    expect(container.querySelector('.game-card-static-line')).toHaveTextContent('line-slot');
    expect(container.querySelector('.game-card-edit-body-inner')).toHaveTextContent('edit-slot');
  });

  it('wraps the summary content in the measured inner element', () => {
    // Both height budgets must be measured from never-clipped inner wrappers —
    // measuring the outer (max-height-capped) element mid-transition shrank
    // the reopen budget and clipped the static line after an edit cycle.
    const { container } = render(<GameCardShell {...defaultProps} />);
    const inner = container.querySelector('.game-card-static-summary-inner');
    expect(inner).not.toBeNull();
    expect(inner!.parentElement).toHaveClass('game-card-static-summary');
    expect(inner!.querySelector('.game-card-static-stats')).not.toBeNull();
    expect(inner!.querySelector('.game-card-static-line')).not.toBeNull();
  });

  it('renders an array summaryLine as one static line per entry, in order', () => {
    const { container } = render(
      <GameCardShell
        {...defaultProps}
        summaryLine={[<span key="a">line-a</span>, <span key="b">line-b</span>]}
      />,
    );
    const lines = container.querySelectorAll('.game-card-static-line');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveTextContent('line-a');
    expect(lines[1]).toHaveTextContent('line-b');
    expect(lines[0].parentElement).toHaveClass('game-card-static-summary-inner');
    expect(lines[1].parentElement).toHaveClass('game-card-static-summary-inner');
  });

  it('renders a single-node summaryLine as exactly one static line', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    expect(container.querySelectorAll('.game-card-static-line')).toHaveLength(1);
  });

  it('renders headerExtra next to the edit toggle', () => {
    const { container } = render(
      <GameCardShell {...defaultProps} headerExtra={<span>extra-slot</span>} />,
    );
    expect(container.querySelector('.game-card-header-actions')).toHaveTextContent('extra-slot');
  });

  // --- Favorite / remove ---

  it('titles buttons with the entity noun', () => {
    render(<GameCardShell {...defaultProps} entityNoun="Arcanist" />);
    expect(screen.getByTitle('Favorite Arcanist')).toBeInTheDocument();
    expect(screen.getByTitle('Remove Arcanist')).toBeInTheDocument();
  });

  it('calls onToggleFavorite with the inverted value', () => {
    const onToggleFavorite = vi.fn();
    render(<GameCardShell {...defaultProps} onToggleFavorite={onToggleFavorite} />);
    fireEvent.click(screen.getByTitle('Favorite Character'));
    expect(onToggleFavorite).toHaveBeenCalledWith(true);
  });

  it('calls onToggleFavorite with false when already favorited', () => {
    const onToggleFavorite = vi.fn();
    render(
      <GameCardShell {...defaultProps} isFavorited={true} onToggleFavorite={onToggleFavorite} />,
    );
    fireEvent.click(screen.getByTitle('Unfavorite Character'));
    expect(onToggleFavorite).toHaveBeenCalledWith(false);
  });

  it('marks the favorite button active when favorited', () => {
    render(<GameCardShell {...defaultProps} isFavorited={true} />);
    expect(screen.getByTitle('Unfavorite Character')).toHaveClass('active');
  });

  describe('confirming remove', () => {
    function renderShell(props: Partial<typeof defaultProps> & { inSheet?: boolean } = {}) {
      const onRemove = vi.fn();
      render(<GameCardShell {...defaultProps} onRemove={onRemove} {...props} />);
      return onRemove;
    }

    it('arms on the first press: reads "Remove?", renames itself, does not remove', () => {
      const onRemove = renderShell();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));

      const armed = screen.getByRole('button', { name: 'Confirm remove Character' });
      expect(armed).toHaveTextContent('Remove?');
      expect(armed).toHaveClass('remove-btn', 'is-confirming');
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('removes on the second press, once, with the click event', () => {
      const onRemove = renderShell();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));
      fireEvent.click(screen.getByRole('button', { name: 'Confirm remove Character' }));

      expect(onRemove).toHaveBeenCalledTimes(1);
      expect(onRemove).toHaveBeenCalledWith(expect.any(Object));
    });

    it('disarms after REMOVE_CONFIRM_MS without removing', () => {
      vi.useFakeTimers();
      const onRemove = renderShell();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));
      act(() => vi.advanceTimersByTime(REMOVE_CONFIRM_MS));

      expect(screen.getByRole('button', { name: 'Remove Character' })).toHaveTextContent('✕');
      expect(onRemove).not.toHaveBeenCalled();
      vi.useRealTimers();
    });

    it('disarms on a press elsewhere', () => {
      const onRemove = renderShell();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));
      fireEvent.pointerDown(screen.getByText('Test Entity'));

      expect(screen.getByRole('button', { name: 'Remove Character' })).toBeInTheDocument();
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('disarms on Escape and keeps the key from an enclosing sheet', () => {
      const onSheetKey = vi.fn();
      document.addEventListener('keydown', onSheetKey);
      const onRemove = renderShell({ inSheet: true });
      const button = screen.getByRole('button', { name: 'Remove Character' });
      fireEvent.click(button);
      fireEvent.keyDown(button, { key: 'Escape' });

      expect(screen.getByRole('button', { name: 'Remove Character' })).toBeInTheDocument();
      expect(onSheetKey).not.toHaveBeenCalled();
      expect(onRemove).not.toHaveBeenCalled();
      document.removeEventListener('keydown', onSheetKey);
    });

    it('lets Escape through to the sheet when not armed', () => {
      const onSheetKey = vi.fn();
      document.addEventListener('keydown', onSheetKey);
      renderShell({ inSheet: true });
      fireEvent.keyDown(screen.getByRole('button', { name: 'Remove Character' }), {
        key: 'Escape',
      });

      expect(onSheetKey).toHaveBeenCalled();
      document.removeEventListener('keydown', onSheetKey);
    });

    it('renders no block remove control on a grid card', () => {
      const { container } = render(<GameCardShell {...defaultProps} />);
      expect(container.querySelector('.remove-btn-block')).toBeNull();
      expect(container.querySelector('.game-card-controls-top .remove-btn')).not.toBeNull();
    });

    describe('in the card sheet', () => {
      it('moves remove out of the header to the end of the edit body', () => {
        const { container } = render(<GameCardShell {...defaultProps} inSheet />);
        expect(container.querySelector('.game-card-controls-top .remove-btn')).toBeNull();

        const inner = container.querySelector('.game-card-edit-body-inner') as HTMLElement;
        const button = screen.getByRole('button', { name: 'Remove Character' });
        expect(inner.lastElementChild).toBe(button);
        expect(button).toHaveClass('remove-btn-block');
        expect(button).toHaveTextContent('Remove Test Entity');
      });

      it('arms to "Remove {name}?" and removes on the second press', () => {
        const onRemove = renderShell({ inSheet: true });
        fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));

        const armed = screen.getByRole('button', { name: 'Confirm remove Character' });
        expect(armed).toHaveTextContent('Remove Test Entity?');
        expect(armed).toHaveClass('remove-btn-block', 'is-confirming');
        expect(onRemove).not.toHaveBeenCalled();

        fireEvent.click(armed);
        expect(onRemove).toHaveBeenCalledTimes(1);
      });

      it('disarms back to "Remove {name}" after REMOVE_CONFIRM_MS', () => {
        vi.useFakeTimers();
        const onRemove = renderShell({ inSheet: true });
        fireEvent.click(screen.getByRole('button', { name: 'Remove Character' }));
        act(() => vi.advanceTimersByTime(REMOVE_CONFIRM_MS));

        expect(screen.getByRole('button', { name: 'Remove Character' })).toHaveTextContent(
          /^Remove Test Entity$/,
        );
        expect(onRemove).not.toHaveBeenCalled();
        vi.useRealTimers();
      });
    });
  });

  // --- Edit toggle / collapse ---

  it('toggles is-editing on the body and hides it again on second click', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    const body = container.querySelector('.game-card-body') as HTMLElement;
    expect(body).not.toHaveClass('is-editing');
    fireEvent.click(screen.getByTitle('Edit'));
    expect(body).toHaveClass('is-editing');
    fireEvent.click(screen.getByTitle('Done editing'));
    expect(body).not.toHaveClass('is-editing');
  });

  it('fires onEditCommit only when edit mode collapses', () => {
    const onEditCommit = vi.fn();
    render(<GameCardShell {...defaultProps} onEditCommit={onEditCommit} />);
    fireEvent.click(screen.getByTitle('Edit'));
    expect(onEditCommit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTitle('Done editing'));
    expect(onEditCommit).toHaveBeenCalledTimes(1);
  });

  // --- Fixed-height summary reserve (opt-in) ---

  it('does not reserve summary rows by default', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    expect(container.querySelector('.game-card')).not.toHaveClass('reserve-summary-rows');
  });

  it('tags the card with reserve-summary-rows when opted in', () => {
    const { container } = render(<GameCardShell {...defaultProps} reserveSummaryRows />);
    expect(container.querySelector('.game-card')).toHaveClass('reserve-summary-rows');
  });

  it('marks the edit body aria-hidden until editing', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    const editBody = container.querySelector('.game-card-edit-body') as HTMLElement;
    expect(editBody).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(screen.getByTitle('Edit'));
    expect(editBody).toHaveAttribute('aria-hidden', 'false');
  });

  // --- Image loading states ---

  it('shows the loading spinner before the image loads', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    expect(container.querySelector('.game-card-image-spinner')).toBeInTheDocument();
  });

  it('hides the loading spinner after the image loads', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    fireEvent.load(screen.getByAltText('Test Entity'));
    expect(container.querySelector('.game-card-image-spinner')).not.toBeInTheDocument();
  });

  it('hides the spinner and falls back to ui-avatars when the image fails', () => {
    const { container } = render(<GameCardShell {...defaultProps} />);
    const img = screen.getByAltText('Test Entity');
    fireEvent.error(img);
    expect(container.querySelector('.game-card-image-spinner')).not.toBeInTheDocument();
    expect(img).toHaveAttribute('src', expect.stringContaining('ui-avatars.com'));
  });

  describe('anodized temper edge', () => {
    it('wears the ramp colour at the given completion', () => {
      const { container } = render(
        <GameCardShell
          {...defaultProps}
          completion={{ percent: 92, missingTargets: [], noTargetSet: false, parts: [] }}
        />,
      );
      const card = container.querySelector('.game-card') as HTMLElement;
      expect(card).toHaveClass('has-temper-edge');
      expect(card.style.getPropertyValue('--temper')).toBe(getProgressStyle(92, 0, 100).color);
    });

    it('edges a completion of exactly 0 in rust', () => {
      const { container } = render(
        <GameCardShell
          {...defaultProps}
          completion={{ percent: 0, missingTargets: [], noTargetSet: false, parts: [] }}
        />,
      );
      const card = container.querySelector('.game-card') as HTMLElement;
      expect(card).toHaveClass('has-temper-edge');
      expect(card.style.getPropertyValue('--temper')).toBe(getProgressStyle(0, 0, 100).color);
    });

    it('renders no edge when the prop is omitted', () => {
      const { container } = render(<GameCardShell {...defaultProps} />);
      const card = container.querySelector('.game-card') as HTMLElement;
      expect(card).not.toHaveClass('has-temper-edge');
      expect(card.style.getPropertyValue('--temper')).toBe('');
    });
  });
});

describe('GameCardShell auto-edit', () => {
  const card = () => document.querySelector('.game-card')!;

  it('shows the card collapsed first, then expands into edit mode on its own', () => {
    vi.useFakeTimers();
    try {
      render(<GameCardShell {...defaultProps} autoEdit />);
      expect(card()).not.toHaveClass('is-editing');
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS - 1));
      expect(card()).not.toHaveClass('is-editing');
      act(() => vi.advanceTimersByTime(1));
      expect(card()).toHaveClass('is-editing');
      expect(screen.getByTitle('Done editing')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('expands when the flag turns true on an already rendered card', () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<GameCardShell {...defaultProps} />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS));
      expect(card()).not.toHaveClass('is-editing');
      rerender(<GameCardShell {...defaultProps} autoEdit />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS));
      expect(card()).toHaveClass('is-editing');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not reopen after the user collapses it by hand', () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<GameCardShell {...defaultProps} autoEdit />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS));
      fireEvent.click(screen.getByTitle('Done editing'));
      rerender(<GameCardShell {...defaultProps} autoEdit />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS * 2));
      expect(card()).not.toHaveClass('is-editing');
    } finally {
      vi.useRealTimers();
    }
  });

  it('never expands when the flag is withdrawn before the delay ends', () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<GameCardShell {...defaultProps} autoEdit />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS - 1));
      rerender(<GameCardShell {...defaultProps} autoEdit={false} />);
      act(() => vi.advanceTimersByTime(AUTO_EDIT_DELAY_MS));
      expect(card()).not.toHaveClass('is-editing');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('GameCardShell in the card sheet', () => {
  const card = () => document.querySelector('.game-card')!;

  it('starts in edit mode at once, with no collapsed beat', () => {
    render(<GameCardShell {...defaultProps} inSheet />);
    expect(card()).toHaveClass('is-editing', 'in-sheet');
    expect(screen.getByTitle('Done editing')).toBeInTheDocument();
  });

  it('fires onEditCommit from the done toggle', () => {
    const onEditCommit = vi.fn();
    render(<GameCardShell {...defaultProps} inSheet onEditCommit={onEditCommit} />);
    fireEvent.click(screen.getByTitle('Done editing'));
    expect(onEditCommit).toHaveBeenCalledTimes(1);
  });

  it('is not in the sheet by default', () => {
    render(<GameCardShell {...defaultProps} />);
    expect(card()).not.toHaveClass('in-sheet');
    expect(card()).not.toHaveClass('is-editing');
  });
});

describe('GameCardShell completion breakdown', () => {
  const completion = {
    percent: 50,
    missingTargets: [],
    noTargetSet: false,
    parts: [{ id: 'level', label: 'Level', earned: 50, possible: 100, hasTarget: true }],
  };
  const toggle = () => screen.getByRole('button', { name: 'Complete 50%' });

  it('is the first item of the edit view, collapsed', () => {
    const { container } = render(
      <GameCardShell {...defaultProps} inSheet completion={completion} />,
    );
    const inner = container.querySelector('.game-card-edit-body-inner')!;
    expect(inner.firstElementChild).toContainElement(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Level')).toBeNull();
  });

  it('opens and closes by keyboard', async () => {
    const user = userEvent.setup();
    render(<GameCardShell {...defaultProps} inSheet completion={completion} />);
    toggle().focus();
    await user.keyboard('{Enter}');
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Level')).toBeInTheDocument();
    await user.keyboard(' ');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Level')).toBeNull();
  });

  it('re-measures the edit body height when it opens', () => {
    const height = vi
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.querySelector('.completion-breakdown-list') ? 300 : 100;
      });
    try {
      const { container } = render(
        <GameCardShell {...defaultProps} inSheet completion={completion} />,
      );
      const card = container.querySelector<HTMLElement>('.game-card')!;
      expect(card.style.getPropertyValue('--game-card-edit-max-height')).toBe('100px');
      fireEvent.click(toggle());
      expect(card.style.getPropertyValue('--game-card-edit-max-height')).toBe('300px');
    } finally {
      height.mockRestore();
    }
  });

  it('stays open and updates while completion changes', () => {
    const { rerender } = render(
      <GameCardShell {...defaultProps} inSheet completion={completion} />,
    );
    fireEvent.click(toggle());
    rerender(
      <GameCardShell
        {...defaultProps}
        inSheet
        completion={{ ...completion, percent: 60, parts: [{ ...completion.parts[0], earned: 60 }] }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Complete 60%' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText('60 / 100')).toBeInTheDocument();
  });

  it('is out of reach while the card is collapsed, and collapsed again on the next edit', () => {
    const { container } = render(<GameCardShell {...defaultProps} completion={completion} />);
    const wrapper = container.querySelector('.completion-breakdown')!.parentElement!;
    expect(wrapper).toHaveAttribute('inert');
    fireEvent.click(screen.getByTitle('Edit'));
    expect(wrapper).not.toHaveAttribute('inert');
    fireEvent.click(toggle());
    fireEvent.click(screen.getByTitle('Done editing'));
    expect(wrapper).toHaveAttribute('inert');
    fireEvent.click(screen.getByTitle('Edit'));
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('is absent without completion', () => {
    const { container } = render(<GameCardShell {...defaultProps} inSheet />);
    expect(container.querySelector('.completion-breakdown')).toBeNull();
  });
});
