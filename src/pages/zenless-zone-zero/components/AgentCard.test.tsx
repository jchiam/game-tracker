import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AgentCard } from './AgentCard';
import type { ZzzTrackedAgent } from '@/types';

const emptyDiscs: ZzzTrackedAgent['discs'] = {
  1: null,
  2: null,
  3: null,
  4: null,
  5: null,
  6: null,
};

const baseAgent: ZzzTrackedAgent = {
  id: '1011',
  name: 'Anby',
  rarity: 3,
  specialty: 'Stun',
  element: 'Elec',
  imageUrl: '/assets/zenless-zone-zero/agents/1011.webp',
  dbId: 'db-1',
  isFavorited: false,
  level: 45,
  mindscape: 2,
  coreSkill: 4,
  skillProgress: 0,
  discs: { ...emptyDiscs },
  buildPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [] },
  wEngineId: null,
  wEngineLevel: 0,
  wEnginePhase: 1,
  wEnginePreferences: [],
};

describe('AgentCard', () => {
  const defaultProps = {
    agent: baseAgent,
    onRemove: vi.fn(),
    onUpdateLevel: vi.fn(),
    onUpdateMindscape: vi.fn(),
    onUpdateCoreSkill: vi.fn(),
    onUpdateSkillProgress: vi.fn(),
    onToggleFavorite: vi.fn(),
    onToggleDisc: vi.fn(),
    onUpdateWEngine: vi.fn(),
    onUpdateWEngineLevel: vi.fn(),
    onUpdateWEnginePhase: vi.fn(),
    onEditWEnginePrefs: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows completion in the header', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    const header = container.querySelector('.game-card-header')!;
    expect(header.querySelector('.build-readout')).toHaveTextContent(/^Complete\d+%GearNo target$/);
  });

  it('lists its completion parts in the edit view', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /^Complete \d+%$/ }));
    const rows = [...container.querySelectorAll('.completion-breakdown-row')];
    expect(rows.map((row) => row.firstElementChild!.textContent)).toEqual([
      'Level',
      'Core Skill',
      'Skills',
      'W-Engine level',
      'W-Engine match',
      'Disc score',
    ]);
  });

  it('wears the temper edge in its completion colour', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    const card = container.querySelector<HTMLElement>('.game-card.has-temper-edge')!;
    const readout = container.querySelector<HTMLElement>('.build-readout-value')!;
    expect(card.style.getPropertyValue('--temper')).toBe(readout.style.color);
  });

  it('renders name and rarity/specialty/element badges with mapped labels', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    expect(screen.getByText('Anby')).toBeInTheDocument();
    expect(container.querySelector('.zzz-rarity-a')?.textContent).toBe('A');
    expect(screen.getByText('Stun').className).toBe(
      'game-badge zzz-specialty-badge zzz-specialty-stun',
    );
    // Verbatim catalog code `Elec` renders with the display label `Electric`.
    expect(screen.getByText('Electric').className).toBe(
      'game-badge zzz-element-badge zzz-element-elec',
    );
  });

  it('maps exact element codes to display labels and modifiers', () => {
    render(
      <AgentCard {...defaultProps} agent={{ ...baseAgent, element: 'AuricEther', rarity: 4 }} />,
    );
    expect(screen.getByText('S').className).toBe('game-badge zzz-rarity-badge zzz-rarity-s');
    expect(screen.getByText('Auric Ink').className).toBe(
      'game-badge zzz-element-badge zzz-element-auric-ink',
    );
  });

  it('renders an unknown element verbatim with the neutral fallback class', () => {
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, element: 'NewElement' }} />);
    expect(screen.getByText('NewElement').className).toBe(
      'game-badge zzz-element-badge zzz-element-unknown',
    );
  });

  it('renders an unknown rarity code and specialty with the neutral fallback classes', () => {
    const { container } = render(
      <AgentCard {...defaultProps} agent={{ ...baseAgent, rarity: 5, specialty: 'NewSpec' }} />,
    );
    expect(container.querySelector('.zzz-rarity-unknown')?.textContent).toBe('5');
    expect(screen.getByText('NewSpec').className).toBe(
      'game-badge zzz-specialty-badge zzz-specialty-unknown',
    );
  });

  it('renders level, mindscape, and core skill summary chips', () => {
    render(<AgentCard {...defaultProps} />);
    expect(screen.getByText('Lv 45')).toBeInTheDocument();
    expect(screen.getAllByText('M2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Core D')).toBeInTheDocument();
  });

  it('maps core skill rungs A→F, with A as the first rung and F as the max', () => {
    const { rerender } = render(
      <AgentCard {...defaultProps} agent={{ ...baseAgent, coreSkill: 1 }} />,
    );
    expect(screen.getByText('Core A')).toBeInTheDocument();
    rerender(<AgentCard {...defaultProps} agent={{ ...baseAgent, coreSkill: 6 }} />);
    expect(screen.getByText('Core F')).toBeInTheDocument();
  });

  it('shows an unenhanced core skill as —', () => {
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, coreSkill: 0 }} />);
    expect(screen.getByText('Core —')).toBeInTheDocument();
  });

  it('shows an out-of-range core skill as —', () => {
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, coreSkill: 7 }} />);
    expect(screen.getByText('Core —')).toBeInTheDocument();
  });

  it('shows a Gated chip led by the Hamster Cage Pass icon when skills are Pass-gated', () => {
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, skillProgress: 1 }} />);
    expect(screen.getByText(/^Gated$/)).toBeInTheDocument();
    expect(screen.getByAltText('Hamster Cage Pass')).toHaveAttribute(
      'src',
      expect.stringContaining('items/hamster-cage-pass.webp'),
    );
    expect(screen.queryByText('Skills ✓')).not.toBeInTheDocument();
  });

  it('shows a Skills ✓ chip when skills are Pass-maxed', () => {
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, skillProgress: 2 }} />);
    expect(screen.getByText('Skills ✓')).toBeInTheDocument();
    expect(screen.queryByAltText('Hamster Cage Pass')).not.toBeInTheDocument();
  });

  it('shows no skill chip when skill progress is untouched', () => {
    render(<AgentCard {...defaultProps} />);
    expect(screen.queryByAltText('Hamster Cage Pass')).not.toBeInTheDocument();
    expect(screen.queryByText('Skills ✓')).not.toBeInTheDocument();
  });

  it('renders the Skills milestone row between Core Skill and the W-Engine group', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);

    const milestones = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.skills-row .toggle-btn'),
    );
    expect(milestones.map((b) => b.textContent)).toEqual(['Lv11', 'Pass Lv12']);
    // Pass Lv12 carries the decorative item icon and names the item in its title
    expect(milestones[0].querySelector('img')).toBeNull();
    expect(milestones[1].querySelector('img.segmented-icon')).toHaveAttribute('alt', '');
    expect(milestones[1]).toHaveAttribute('title', 'Pass Lv12 — Hamster Cage Pass');

    // Section order: … Core Skill → Skills → W-Engine group
    const labels = Array.from(container.querySelectorAll('.section-header')).map(
      (el) => el.textContent,
    );
    const coreIdx = labels.findIndex((l) => l?.includes('Core Skill'));
    const skillsIdx = labels.findIndex((l) => l?.startsWith('Skills'));
    const engineIdx = labels.findIndex((l) => l?.includes('Equipped'));
    expect(coreIdx).toBeGreaterThanOrEqual(0);
    expect(skillsIdx).toBe(coreIdx + 1);
    expect(engineIdx).toBeGreaterThan(skillsIdx);
  });

  it('reflects skill progress in the Skills section value', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <AgentCard {...defaultProps} agent={{ ...baseAgent, skillProgress: 2 }} />,
    );
    await enterEditMode(user);
    expect(screen.getByText('Maxed')).toBeInTheDocument();
    rerender(<AgentCard {...defaultProps} agent={{ ...baseAgent, skillProgress: 1 }} />);
    expect(screen.getByText('Pass-gated')).toBeInTheDocument();
  });

  it('selects and deselects skill milestones through the segmented row', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} agent={{ ...baseAgent, skillProgress: 1 }} />);
    await enterEditMode(user);

    await user.click(screen.getByRole('button', { name: 'Pass Lv12 — Hamster Cage Pass' }));
    expect(defaultProps.onUpdateSkillProgress).toHaveBeenCalledWith('1011', 2);

    // Clicking the active milestone deselects back to not started
    await user.click(screen.getByRole('button', { name: 'Lv11' }));
    expect(defaultProps.onUpdateSkillProgress).toHaveBeenLastCalledWith('1011', 0);
  });

  it('updates level via the slider', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(slider.max).toBe('60');
    fireEvent.change(slider, { target: { value: '60' } });
    expect(defaultProps.onUpdateLevel).toHaveBeenCalledWith('1011', 60);
  });

  it('calls onRemove from the remove control', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await user.click(screen.getByTitle('Remove Agent'));
    await user.click(screen.getByTitle('Confirm remove Agent'));
    expect(defaultProps.onRemove).toHaveBeenCalledWith('1011', expect.any(Object));
  });

  // The edit body is aria-hidden until the edit toggle is clicked.
  async function enterEditMode(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByTitle('Edit'));
  }

  it('calls onUpdateMindscape when a mindscape rung is clicked', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    await user.click(screen.getByRole('button', { name: 'M6' }));
    expect(defaultProps.onUpdateMindscape).toHaveBeenCalledWith('1011', 6);
  });

  it('calls onUpdateCoreSkill with the rung position, A being the first rung', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    await user.click(screen.getByRole('button', { name: 'A' }));
    expect(defaultProps.onUpdateCoreSkill).toHaveBeenCalledWith('1011', 1);
  });

  it('calls onUpdateCoreSkill with 6 for the max rung F', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    await user.click(screen.getByRole('button', { name: 'F' }));
    expect(defaultProps.onUpdateCoreSkill).toHaveBeenCalledWith('1011', 6);
  });

  it('deselecting the selected core skill rung returns 0', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    // baseAgent sits at core skill 4, which is rung D
    await user.click(screen.getByRole('button', { name: 'D' }));
    expect(defaultProps.onUpdateCoreSkill).toHaveBeenCalledWith('1011', 0);
  });

  it('renders the core skill row as a cumulative ladder', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AgentCard {...defaultProps} agent={{ ...baseAgent, coreSkill: 3 }} />,
    );
    await enterEditMode(user);
    const rungs = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.core-skill-row .toggle-btn'),
    );
    expect(rungs.map((b) => b.textContent)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    // A–C attained (the prerequisite chain), D–F not
    expect(rungs.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'true',
      'true',
      'true',
      'false',
      'false',
      'false',
    ]);
    expect(rungs.slice(0, 3).every((b) => b.classList.contains('rung-attained'))).toBe(true);
    expect(rungs.slice(3).some((b) => b.classList.contains('rung-attained'))).toBe(false);
  });

  it('calls onToggleFavorite from the favorite control', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} />);
    const favoriteBtn = container.querySelector('.favorite-btn') as HTMLButtonElement;
    await user.click(favoriteBtn);
    expect(defaultProps.onToggleFavorite).toHaveBeenCalledWith('1011', true);
  });

  // --- Drive Discs ---

  const agentWithGear = (): ZzzTrackedAgent => ({
    ...baseAgent,
    discs: {
      ...emptyDiscs,
      1: { suitId: '31000', mainStat: 'HP', subStats: [] },
      4: { suitId: '31000', mainStat: 'CRIT Rate', subStats: ['ATK%'] },
      5: { suitId: '31600', mainStat: 'ATK%', subStats: [] },
    },
    buildPreferences: {
      mainStats: { 4: [{ stat: 'CRIT Rate', operator: null, orderIndex: 0 }], 5: [], 6: [] },
      subStats: [{ stat: 'ATK%', operator: null, orderIndex: 0 }],
      discSuit4Id: '31000',
      discSuit2Id: '31600',
      comments: 'stun crit',
    },
  });

  it('hides the score badge on the -1 sentinel (no preferences)', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    expect(container.querySelector('.score-badge')).toBeNull();
  });

  it('shows the score badge when preferences and discs are set', () => {
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    expect(container.querySelector('.score-badge')).not.toBeNull();
  });

  it('renders the suit digest line with short names and counts', () => {
    render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    // 31000 = Woodpecker Electro ×2, 31600 = Swing Jazz ×1, sorted by count.
    expect(screen.getByText('Woodpecker 2')).toBeInTheDocument();
    expect(screen.getByText('Swing 1')).toBeInTheDocument();
  });

  it('renders an em-dash digest when no discs are equipped', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    expect(container.querySelector('.no-equip')?.textContent).toBe('—');
  });

  it('renders six disc slot cells and reports clicks with the numeric slot', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    await user.click(screen.getByTitle('Edit'));
    const cells = container.querySelectorAll('.equip-slot-cell');
    expect(cells).toHaveLength(6);
    await user.click(cells[4]);
    expect(defaultProps.onToggleDisc).toHaveBeenCalledWith('1011', 5);
  });

  it('marks equipped slot cells active with the suit icon image', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    await user.click(screen.getByTitle('Edit'));
    expect(container.querySelectorAll('.equip-slot-cell.active')).toHaveLength(3);
    expect(container.querySelectorAll('.equip-slot-img')).toHaveLength(3);
  });

  it('hides a suit icon image that fails to load', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    await user.click(screen.getByTitle('Edit'));
    const img = container.querySelector('.equip-slot-img') as HTMLImageElement;
    fireEvent.error(img);
    expect(img.style.display).toBe('none');
  });

  it('hides the Target Build readout when no preference is set', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} />);
    await user.click(screen.getByTitle('Edit'));
    expect(container.querySelector('.build-prefs-display')).toBeNull();
  });

  it('shows the Target Build readout with suit badges, chains, and comments', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithGear()} />);
    await user.click(screen.getByTitle('Edit'));
    expect(container.querySelector('.build-prefs-display')).not.toBeNull();
    const suitBadges = [...container.querySelectorAll('.pref-stat-badge')].map(
      (el) => el.textContent,
    );
    expect(suitBadges).toContain('Woodpecker Electro');
    expect(suitBadges).toContain('Swing Jazz');
    expect(screen.getByText('stun crit')).toBeInTheDocument();
  });

  // --- W-Engine ---

  // Hellfire Gears (14110) and Steam Oven (13005) are Stun engines — matching
  // Anby's specialty so the strict filter keeps them selectable.
  const agentWithWEngine = (): ZzzTrackedAgent => ({
    ...baseAgent,
    wEngineId: '14110',
    wEngineLevel: 50,
    wEnginePhase: 3,
    wEnginePreferences: ['14110', '13005'],
  });

  it('renders the W-Engine summary line with name, level, Phase, and rank badge', () => {
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    expect(screen.getByText('Hellfire Gears')).toBeInTheDocument();
    expect(screen.getByText(/Lv 50/)).toBeInTheDocument();
    // /P3/ alone would also match the edit body's Phase rung button.
    expect(screen.getByText(/· P3/)).toBeInTheDocument();
    expect(container.querySelector('.wengine-match-badge')?.textContent).toBe('#1');
  });

  it('shows Off-build when the equipped engine is not in the preference list', () => {
    const agent = { ...agentWithWEngine(), wEnginePreferences: ['13005'] };
    const { container } = render(<AgentCard {...defaultProps} agent={agent} />);
    expect(container.querySelector('.wengine-match-badge')?.textContent).toBe('Off-build');
  });

  it('hides the match badge without preferences and renders an em-dash when unequipped', () => {
    const { container } = render(<AgentCard {...defaultProps} />);
    expect(container.querySelector('.wengine-match-badge')).toBeNull();
    // Line 1 (engine) and line 2 (discs) both show the em-dash placeholder.
    expect(container.querySelectorAll('.no-equip')).toHaveLength(2);
  });

  it('equip select offers only same-specialty engines and reports changes', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    const select = container.querySelector(
      `select[name="wengine-${baseAgent.id}"]`,
    ) as HTMLSelectElement;
    const labels = [...select.options].map((o) => o.textContent);
    expect(labels).toContain('Hellfire Gears (S)');
    expect(labels).not.toContain('Deep Sea Visitor (S)'); // Attack engine — filtered out
    await user.selectOptions(select, '14110');
    expect(defaultProps.onUpdateWEngine).toHaveBeenCalledWith('1011', '14110');
  });

  it('W-Engine level slider spans 0–60 and reports changes', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    await enterEditMode(user);
    const slider = container.querySelector(
      `input[name="wengine-level-${baseAgent.id}"]`,
    ) as HTMLInputElement;
    expect(slider.min).toBe('0');
    expect(slider.max).toBe('60');
    fireEvent.change(slider, { target: { value: '60' } });
    expect(defaultProps.onUpdateWEngineLevel).toHaveBeenCalledWith('1011', 60);
  });

  it('Phase rung click reports the numeric phase', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    await enterEditMode(user);
    await user.click(screen.getByRole('button', { name: 'P5' }));
    expect(defaultProps.onUpdateWEnginePhase).toHaveBeenCalledWith('1011', 5);
  });

  it('renders the preference strip with rank badges; tapping only toggles the caption', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    await enterEditMode(user);
    const tiles = container.querySelectorAll('.wengine-pref-tile');
    expect(tiles).toHaveLength(2);
    expect(container.querySelector('.wengine-pref-rank')?.textContent).toBe('#1');
    await user.click(tiles[1]);
    expect(container.querySelector('.wengine-pref-caption')?.textContent).toContain('Steam Oven');
    // Display-only tiles — no mutation callbacks fire.
    expect(defaultProps.onUpdateWEngine).not.toHaveBeenCalled();
    await user.click(tiles[1]);
    expect(container.querySelector('.wengine-pref-caption')).toBeNull();
  });

  it('collapses ranks past the cap into a +N overflow tile that opens the editor', async () => {
    const user = userEvent.setup();
    const agent = {
      ...agentWithWEngine(),
      wEnginePreferences: ['14110', '13005', '13101', '13006', '12007', '14125'],
    };
    const { container } = render(<AgentCard {...defaultProps} agent={agent} />);
    await enterEditMode(user);
    const overflow = container.querySelector('.wengine-pref-overflow') as HTMLElement;
    expect(overflow.textContent).toBe('+1');
    await user.click(overflow);
    expect(defaultProps.onEditWEnginePrefs).toHaveBeenCalledWith('1011');
  });

  it('hides the summary W-Engine icon when it fails to load', () => {
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    const img = container.querySelector('.wengine-icon') as HTMLImageElement;
    fireEvent.error(img);
    expect(img.style.display).toBe('none');
  });

  it('hides a strip tile icon that fails to load', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    await enterEditMode(user);
    const img = container.querySelector('.wengine-pref-tile .equip-slot-img') as HTMLImageElement;
    fireEvent.error(img);
    expect(img.style.display).toBe('none');
  });

  it('renders the em-dash line when the equipped engine id is not in the catalog', () => {
    const agent = { ...agentWithWEngine(), wEngineId: 'ghost', wEnginePreferences: [] };
    const { container } = render(<AgentCard {...defaultProps} agent={agent} />);
    expect(container.querySelectorAll('.no-equip').length).toBeGreaterThanOrEqual(1);
  });

  it('clearing the equip select reports null', async () => {
    const user = userEvent.setup();
    const { container } = render(<AgentCard {...defaultProps} agent={agentWithWEngine()} />);
    await enterEditMode(user);
    const select = container.querySelector(
      `select[name="wengine-${baseAgent.id}"]`,
    ) as HTMLSelectElement;
    await user.selectOptions(select, '');
    expect(defaultProps.onUpdateWEngine).toHaveBeenCalledWith('1011', null);
  });

  it('falls back to the raw id for a preference not in the catalog, in tile title and caption', async () => {
    const user = userEvent.setup();
    const agent = { ...agentWithWEngine(), wEnginePreferences: ['ghost-id'] };
    const { container } = render(<AgentCard {...defaultProps} agent={agent} />);
    await enterEditMode(user);
    const tile = container.querySelector('.wengine-pref-tile') as HTMLElement;
    expect(tile.title).toBe('ghost-id');
    await user.click(tile);
    expect(container.querySelector('.wengine-pref-caption')?.textContent).toContain('ghost-id');
  });

  it('shows the Target Build readout when only the 2pc suit is picked', async () => {
    const user = userEvent.setup();
    const agent = {
      ...baseAgent,
      buildPreferences: {
        mainStats: { 4: [], 5: [], 6: [] },
        subStats: [],
        discSuit2Id: '31600',
      },
    };
    const { container } = render(<AgentCard {...defaultProps} agent={agent} />);
    await user.click(screen.getByTitle('Edit'));
    const suitBadges = [...container.querySelectorAll('.pref-stat-badge')].map(
      (el) => el.textContent,
    );
    expect(suitBadges).toContain('Swing Jazz');
  });

  it('Edit Preferences button opens the W-Engine editor', async () => {
    const user = userEvent.setup();
    render(<AgentCard {...defaultProps} />);
    await enterEditMode(user);
    await user.click(screen.getByRole('button', { name: 'Edit Preferences' }));
    expect(defaultProps.onEditWEnginePrefs).toHaveBeenCalledWith('1011');
  });
});
