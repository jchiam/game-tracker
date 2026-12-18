import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { PriorityView, type PriorityViewConfig } from '@/components/priority/PriorityView';
import { flagGap, levelGap } from '@/utils/buildPriority';
import { createMockSession } from '@/test/mocks/supabase';
import type { Party } from '@/types';

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  skills: boolean;
}

const gateIcon = { src: '/gate.webp', alt: '' };

const config: PriorityViewConfig<Unit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    { ...flagGap<Unit>('skills', 'Skills', (u) => u.skills), icon: () => gateIcon },
  ],
  resolveImage: (u) => `/face/${u.id}.webp`,
  nouns: { partiesLower: 'lineups', partiesTab: 'Lineups' },
};

const unit = (id: string, name: string, over: Partial<Unit> = {}): Unit => ({
  id,
  name,
  isFavorited: false,
  level: 80,
  skills: true,
  ...over,
});

const party = (name: string, tier: string | null, ids: string[]): Party => ({
  id: name,
  profileId: 'p',
  name,
  notes: null,
  tier,
  members: ids.map((entityId, slotIndex) => ({ entityId, slotIndex })),
  createdAt: '',
});

type Props = ComponentProps<typeof PriorityView<Unit>>;

function renderView(overrides: Partial<Props> = {}) {
  const props: Props = {
    config,
    parties: [party('Abyss', 'S+', ['kafka', 'robin']), party('Bench', null, ['march'])],
    entities: [
      unit('kafka', 'Kafka', { level: 70, skills: false }),
      unit('robin', 'Robin', { level: 60 }),
      unit('march', 'March', { skills: false }),
      unit('done', 'Done'),
    ],
    session: createMockSession(),
    isAuthLoading: false,
    isLoading: false,
    isLoadError: false,
    onRetry: vi.fn(),
    onSignIn: vi.fn(),
    onOpenEntity: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<PriorityView {...props} />) };
}

describe('PriorityView', () => {
  it('renders tier groups with ranked rows in derivation order', () => {
    renderView();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'S+',
      'Untiered',
    ]);
    const rows = screen.getAllByRole('button');
    expect(rows.map((r) => within(r).getByText(/^\d+$/).textContent)).toEqual(['1', '2', '3']);
    expect(rows.map((r) => r.querySelector('.priority-name')?.textContent)).toEqual([
      'Robin',
      'Kafka',
      'March',
    ]);
  });

  it('shows one chip per open gap, the gate icon, the face, and the source parties', () => {
    renderView();
    const kafka = screen.getByRole('button', { name: /Kafka/ });
    const chips = [...kafka.querySelectorAll('.stat-chip')];
    expect(chips.map((c) => c.textContent)).toEqual(['Lv 70/80', 'Skills']);
    expect(chips[1].querySelector('img')).toHaveAttribute('src', '/gate.webp');
    expect(kafka.querySelector('.priority-face')).toHaveAttribute('src', '/face/kafka.webp');
    expect(within(kafka).getByText('Abyss')).toBeInTheDocument();
  });

  it('moves a member to its new group when its party tier changes', () => {
    const entities = [unit('kafka', 'Kafka', { level: 70 }), unit('robin', 'Robin', { level: 60 })];
    const { props, rerender } = renderView({
      entities,
      parties: [party('Abyss', 'B', ['kafka']), party('Story', 'A', ['robin'])],
    });
    const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings()).toEqual(['A', 'B']);

    rerender(
      <PriorityView
        {...props}
        parties={[party('Abyss', 'S', ['kafka']), party('Story', 'A', ['robin'])]}
      />,
    );
    expect(headings()).toEqual(['S', 'A']);
    expect(screen.getByTitle('Open Kafka in the roster')).toHaveTextContent('1');
  });

  it('colours tier headings with the canonical tier class', () => {
    renderView();
    expect(screen.getByRole('heading', { name: 'S+' })).toHaveClass('tier-banner-Splus');
    expect(screen.getByRole('heading', { name: 'Untiered' })).toHaveClass('priority-tier-untiered');
  });

  it('opens the entity on row activation and exposes no other control', async () => {
    const user = userEvent.setup();
    const { props } = renderView();
    await user.click(screen.getByRole('button', { name: /Robin/ }));
    expect(props.onOpenEntity).toHaveBeenCalledWith(expect.objectContaining({ id: 'robin' }));

    screen.getByRole('button', { name: /Kafka/ }).focus();
    await user.keyboard('{Enter}');
    expect(props.onOpenEntity).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'kafka' }));

    // Read-only: rows are the only interactive elements.
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(document.querySelector('input, select, textarea')).toBeNull();
  });

  it('shows the loading surface while auth is resolving', () => {
    renderView({ isAuthLoading: true, session: null });
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in…');
  });

  it('shows the sign-in prompt when signed out', async () => {
    const { props } = renderView({ session: null });
    await userEvent.setup().click(screen.getByRole('button', { name: /sign in/i }));
    expect(props.onSignIn).toHaveBeenCalled();
  });

  it('shows the loading surface while the roster or parties load', () => {
    renderView({ isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Loading your priorities…');
  });

  it('shows the error surface with a working retry when a load failed', async () => {
    const { props } = renderView({ isLoadError: true });
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your priorities.");
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
    expect(props.onRetry).toHaveBeenCalled();
  });

  it('tells the user to create a party when none exist', () => {
    renderView({ parties: [] });
    expect(
      screen.getByText('No lineups yet. Create one in the Lineups view to build a priority list.'),
    ).toBeInTheDocument();
  });

  it('says nothing is left when every member is finished', () => {
    renderView({ parties: [party('Done team', 'S', ['done'])] });
    expect(
      screen.getByText('Nothing left to build. Every member of your lineups is finished.'),
    ).toBeInTheDocument();
  });
});
