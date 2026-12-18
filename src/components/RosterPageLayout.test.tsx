import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { createMockSession } from '@/test/mocks/supabase';

type LayoutProps = ComponentProps<typeof RosterPageLayout>;

function renderLayout(overrides: Partial<LayoutProps> = {}) {
  const props: LayoutProps = {
    title: 'Game',
    subtitle: 'Sub',
    secondViewLabel: 'Lineups',
    view: 'roster',
    onViewChange: vi.fn(),
    session: createMockSession(),
    isAuthLoading: false,
    isInitialLoad: false,
    isLoadError: false,
    onRetry: vi.fn(),
    onSignIn: vi.fn(),
    hasTracked: true,
    hasMatches: true,
    emptyMessage: 'Empty',
    noMatchMessage: 'No match',
    search: { value: '', placeholder: 'Search...', onChange: vi.fn() },
    sort: { active: true, label: 'AZ', title: 'Sorted', onToggle: vi.fn() },
    add: { title: 'Add Thing', onClick: vi.fn(), disabled: false },
    cards: <div>roster cards</div>,
    secondView: <div>second content</div>,
    pendingSaveCount: 0,
    ...overrides,
  };
  return { props, ...render(<RosterPageLayout {...props} />) };
}

const tabs = () => screen.getAllByRole('button').filter((b) => b.classList.contains('view-btn'));

describe('RosterPageLayout third view', () => {
  it('shows two tabs and no third-view content when no third view is passed', () => {
    renderLayout();
    expect(tabs().map((t) => t.textContent)).toEqual(['Roster', 'Lineups']);
    expect(screen.getByText('roster cards')).toBeInTheDocument();
  });

  it('renders the third tab after the second when label and content are given', () => {
    renderLayout({ thirdViewLabel: 'Priority', thirdView: <div>third content</div> });
    expect(tabs().map((t) => t.textContent)).toEqual(['Roster', 'Lineups', 'Priority']);
    expect(screen.queryByText('third content')).not.toBeInTheDocument();
  });

  it('omits the third tab when only the label is given', () => {
    renderLayout({ thirdViewLabel: 'Priority' });
    expect(tabs()).toHaveLength(2);
  });

  it('requests the third view when its tab is clicked', async () => {
    const { props } = renderLayout({ thirdViewLabel: 'Priority', thirdView: <div>third</div> });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Priority' }));
    expect(props.onViewChange).toHaveBeenCalledWith('third');
  });

  it('renders the third view in place of the grid and hides the roster controls', () => {
    renderLayout({
      view: 'third',
      thirdViewLabel: 'Priority',
      thirdView: <div>third content</div>,
    });
    expect(screen.getByText('third content')).toBeInTheDocument();
    expect(screen.queryByText('roster cards')).not.toBeInTheDocument();
    expect(screen.queryByText('second content')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Add Thing')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
  });

  it('still renders the second view when it is active', () => {
    renderLayout({
      view: 'second',
      thirdViewLabel: 'Priority',
      thirdView: <div>third content</div>,
    });
    expect(screen.getByText('second content')).toBeInTheDocument();
    expect(screen.queryByText('third content')).not.toBeInTheDocument();
  });
});
