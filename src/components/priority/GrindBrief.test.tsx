import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { GrindBrief } from '@/components/priority/GrindBrief';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { equipGap, flagGap, levelGap, scoreGap } from '@/utils/buildPriority';
import type { Party } from '@/types';

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  skills: boolean;
  weapon: boolean;
  score: number;
}

const gateIcon = { src: '/gate.webp', alt: '' };

const config: PriorityViewConfig<Unit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    // Gated at every open rung here: the icon alone makes it blocked.
    { ...flagGap<Unit>('skills', 'Skills gated', (u) => u.skills), icon: () => gateIcon },
    equipGap('weapon', 'No Weapon', (u) => u.weapon),
    scoreGap('relics', 'Relics', (u) => u.score),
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
  weapon: true,
  score: 95,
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

type Props = ComponentProps<typeof GrindBrief<Unit>>;

function renderBrief(overrides: Partial<Props> = {}) {
  const props: Props = {
    config,
    parties: [
      party('Abyss', 'S+', ['kafka', 'robin', 'bare', 'gated']),
      party('Story', 'A', ['march', 'pela']),
    ],
    entities: [
      unit('kafka', 'Kafka', { score: 60 }),
      unit('robin', 'Robin', { level: 70, weapon: false, score: 40 }),
      unit('bare', 'Bare', { weapon: false }),
      unit('gated', 'Gated', { skills: false }),
      unit('march', 'March', { level: 20 }),
      unit('pela', 'Pela', { level: 30 }),
    ],
    onOpenEntity: vi.fn(),
    onOpenPriority: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<GrindBrief {...props} />) };
}

const rows = () => within(screen.getByRole('list')).getAllByRole('button');
const names = () => rows().map((r) => r.querySelector('.priority-name')?.textContent);

describe('GrindBrief', () => {
  it('lists the top three farmable entities: tier, then finite before score-only', () => {
    renderBrief();
    expect(screen.getByRole('heading', { name: 'Grind Next' })).toBeInTheDocument();
    // Bare (no weapon) and Gated (gate item) are skipped; Pela is the fourth.
    expect(names()).toEqual(['Robin', 'Kafka', 'March']);
  });

  it('takes a title and labels its section with a heading unique to the instance', () => {
    const { props } = renderBrief({ title: 'Honkai Star Rail' });
    render(<GrindBrief {...props} title="Zenless Zone Zero" />);
    const sections = screen.getAllByRole('region');
    expect(sections.map((s) => s.getAttribute('aria-labelledby'))).toHaveLength(2);
    expect(new Set(sections.map((s) => s.getAttribute('aria-labelledby'))).size).toBe(2);
    expect(screen.getByRole('region', { name: 'Honkai Star Rail' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Zenless Zone Zero' })).toBeInTheDocument();
  });

  it('shows the face, the tier, and only the farmable chips', () => {
    renderBrief();
    const robin = screen.getByRole('button', { name: /Robin/ });
    expect(robin.querySelector('.priority-face')).toHaveAttribute('src', '/face/robin.webp');
    expect(robin.querySelector('.grind-brief-tier')).toHaveTextContent('S+');
    expect(robin.querySelector('.grind-brief-tier')).toHaveClass('tier-banner-Splus');
    expect([...robin.querySelectorAll('.stat-chip')].map((c) => c.textContent)).toEqual([
      'Lv 70/80',
      'Relics C',
    ]);
    expect(within(robin).queryByText('No Weapon')).toBeNull();
  });

  it('labels an untiered row', () => {
    renderBrief({ parties: [party('Loose', null, ['march'])] });
    const tier = rows()[0].querySelector('.grind-brief-tier');
    expect(tier).toHaveTextContent('Untiered');
    expect(tier).toHaveClass('priority-tier-untiered');
  });

  it('shows every candidate when there are fewer than three', () => {
    renderBrief({ parties: [party('Story', 'A', ['march', 'pela'])] });
    expect(names()).toEqual(['March', 'Pela']);
  });

  it('renders nothing with no parties', () => {
    const { container } = renderBrief({ parties: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when no party member has a farmable gap', () => {
    const { container } = renderBrief({ parties: [party('Stuck', 'S', ['bare', 'gated'])] });
    expect(container).toBeEmptyDOMElement();
  });

  it('opens the entity on row activation, by pointer and keyboard', async () => {
    const user = userEvent.setup();
    const { props } = renderBrief();
    await user.click(screen.getByRole('button', { name: /Kafka/ }));
    expect(props.onOpenEntity).toHaveBeenCalledWith(expect.objectContaining({ id: 'kafka' }));

    screen.getByRole('button', { name: /March/ }).focus();
    await user.keyboard('{Enter}');
    expect(props.onOpenEntity).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'march' }));
  });

  it('switches to the Priority view from its control and edits nothing', async () => {
    const user = userEvent.setup();
    const { props } = renderBrief();
    await user.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(props.onOpenPriority).toHaveBeenCalledTimes(1);
    expect(props.onOpenEntity).not.toHaveBeenCalled();
    // Read-only: three rows and the Priority control are the only controls.
    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(document.querySelector('input, select, textarea')).toBeNull();
  });
});
