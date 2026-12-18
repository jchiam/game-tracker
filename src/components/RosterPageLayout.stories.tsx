import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { RosterPageLayout } from './RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { levelGap, scoreGap } from '@/utils/buildPriority';
import type { RosterViewFilterRow, RosterViewFilters } from '@/hooks/useRosterView';
import { getItemIconUrl } from '@/lib/imagekit';
import type { Session } from '@supabase/supabase-js';

const meta = {
  title: 'Components/RosterPageLayout',
  component: RosterPageLayout,
  tags: ['autodocs'],
} satisfies Meta<typeof RosterPageLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

interface BriefUnit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  score: number;
}

const briefUnits: BriefUnit[] = [
  { id: 'acheron', name: 'Acheron', isFavorited: false, level: 70, score: 95 },
  { id: 'aglaea', name: 'Aglaea', isFavorited: false, level: 80, score: 60 },
  { id: 'robin', name: 'Robin', isFavorited: false, level: 60, score: 40 },
];

const briefConfig: PriorityViewConfig<BriefUnit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    scoreGap('relics', 'Relics', (u) => u.score),
  ],
  // Inline placeholder so the story needs no CDN art.
  resolveImage: () =>
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Crect width='44' height='44' fill='%23555'/%3E%3C/svg%3E",
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};

const mockSession = {
  access_token: 'mock-token',
  token_type: 'bearer',
  expires_in: 3600,
  refresh_token: 'mock-refresh-token',
  user: {
    id: 'mock-user-id',
    email: 'trailblazer@example.com',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
  },
} as unknown as Session;

const baseArgs = {
  title: 'Honkai Star Rail',
  subtitle: 'Roster and party configuration tracker.',
  secondViewLabel: 'Lineups',
  view: 'roster' as const,
  onViewChange: fn(),
  session: mockSession,
  isAuthLoading: false,
  isInitialLoad: false,
  isLoadError: false,
  onRetry: fn(),
  onSignIn: fn(),
  hasTracked: true,
  hasMatches: true,
  emptyMessage: "Your roster is empty. Click '+' to start tracking characters.",
  noMatchMessage: 'No characters match your current filters.',
  search: {
    value: '',
    placeholder: 'Search characters by name, type, path...',
    onChange: fn(),
  },
  sort: {
    active: false,
    label: 'Level',
    title: 'Toggle level sort direction',
    onToggle: fn(),
  },
  add: {
    title: 'Add Character',
    onClick: fn(),
    disabled: false,
  },
  cards: (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '16px',
        width: '100%',
      }}
    >
      <div
        className="game-card"
        style={{
          height: '180px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--color-ui-border)',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--color-text-primary)' }}>
            Kafka
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-brand-primary)' }}>
            5★ Nihility • Lightning
          </span>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>Lv 80 / E0</div>
      </div>
      <div
        className="game-card"
        style={{
          height: '180px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--color-ui-border)',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--color-text-primary)' }}>
            Acheron
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-brand-primary)' }}>
            5★ Nihility • Lightning
          </span>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>Lv 80 / E2</div>
      </div>
    </div>
  ),
  secondView: (
    <div
      style={{
        padding: '32px',
        background: 'rgba(25, 25, 35, 0.5)',
        border: '1px dashed var(--color-ui-border)',
        borderRadius: '12px',
        textAlign: 'center',
        color: 'var(--color-text-secondary)',
      }}
    >
      <h3>No Saved Lineups</h3>
      <p>Configure team compositions in the Lineups tab.</p>
    </div>
  ),
  pendingSaveCount: 0,
};

export const Unauthenticated: Story = {
  args: {
    ...baseArgs,
    session: null,
  },
};

export const CheckingSignIn: Story = {
  args: {
    ...baseArgs,
    session: null,
    isAuthLoading: true,
  },
};

export const InitialLoad: Story = {
  args: {
    ...baseArgs,
    isInitialLoad: true,
  },
};

export const LoadError: Story = {
  args: {
    ...baseArgs,
    isLoadError: true,
  },
};

export const EmptyRoster: Story = {
  args: {
    ...baseArgs,
    hasTracked: false,
  },
};

export const NoMatches: Story = {
  args: {
    ...baseArgs,
    hasMatches: false,
    search: {
      ...baseArgs.search,
      value: 'NonExistentCharacter',
    },
  },
};

export const RosterActive: Story = {
  args: {
    ...baseArgs,
  },
};

/**
 * The `brief` slot (Grind Brief) above the roster cards. The layout hides it
 * on any other view, in every load state, and while a search or filter is on.
 */
export const WithGrindBrief: Story = {
  args: {
    ...baseArgs,
    brief: (
      <GrindBrief
        config={briefConfig}
        parties={[
          {
            id: 'abyss',
            profileId: 'p',
            name: 'Abyss',
            notes: null,
            tier: 'S+',
            members: briefUnits.map((u, slotIndex) => ({ entityId: u.id, slotIndex })),
            createdAt: '',
          },
        ]}
        entities={briefUnits}
        onOpenEntity={fn()}
        onOpenPriority={fn()}
      />
    ),
  },
};

/** P5X editor matrix, as the draft holds it while the dialog is open. */
const p5xRows: RosterViewFilterRow[] = [
  {
    key: 'weapon',
    label: 'Weapon',
    mode: 'any',
    chips: [
      {
        key: 'weapon',
        label: 'Sub-5★',
        fullLabel: 'Weapon · Sub-5★',
        exclusive: false,
        active: false,
        title: 'Show only thieves with a sub-5★ weapon',
        toggle: fn(),
      },
      {
        key: 'weaponLevel',
        label: 'Under Lv 80',
        fullLabel: 'Weapon · Under Lv 80',
        exclusive: false,
        active: false,
        title: 'Show only thieves with a weapon below Lv 80',
        toggle: fn(),
      },
    ],
  },
  {
    key: 'mindscape',
    label: 'Mindscape',
    mode: 'one',
    chips: [
      {
        key: 'mindscapeOuter',
        label: 'No Outer',
        fullLabel: 'Mindscape · No Outer',
        exclusive: false,
        active: true,
        title: 'Show all thieves',
        toggle: fn(),
      },
      {
        key: 'mindscapeInner',
        label: 'Inner pending',
        fullLabel: 'Mindscape · Inner pending',
        exclusive: false,
        active: false,
        title: 'Show only thieves with Outer Mindscape done and Inner pending',
        toggle: fn(),
      },
      {
        key: 'venus',
        label: 'Venus-gated',
        fullLabel: 'Mindscape · Venus-gated',
        icon: getItemIconUrl('/assets/persona-5-phantom-x/items/venus-gem.webp'),
        exclusive: false,
        active: false,
        title: 'Show only thieves whose Inner Mindscape waits on a Venus Gem',
        toggle: fn(),
      },
    ],
  },
  {
    key: 'revelations',
    label: 'Revelations',
    mode: 'any',
    chips: [
      {
        key: 'revelations',
        label: 'Open slots',
        fullLabel: 'Revelations · Open slots',
        exclusive: false,
        active: false,
        title: 'Show only thieves with open revelation slots',
        toggle: fn(),
      },
      {
        key: 'revelationPrefs',
        label: 'No build',
        fullLabel: 'Revelations · No build',
        exclusive: false,
        active: false,
        title: 'Show only thieves with no revelation Target Build set',
        toggle: fn(),
      },
    ],
  },
  {
    key: 'skills',
    label: 'Skills',
    mode: 'one',
    chips: [
      {
        key: 'skillsBase',
        label: 'Under Lv 8',
        fullLabel: 'Skills · Under Lv 8',
        exclusive: false,
        active: false,
        title: 'Show only thieves whose skills are below the Lv8 incense cap',
        toggle: fn(),
      },
      {
        key: 'rose',
        label: 'Rose-gated',
        fullLabel: 'Skills · Rose-gated',
        icon: getItemIconUrl('/assets/persona-5-phantom-x/items/everlasting-incense.webp'),
        exclusive: false,
        active: false,
        title: 'Show only thieves waiting on Everlasting Incense',
        toggle: fn(),
      },
    ],
  },
];

const p5xFilters: RosterViewFilters = {
  accent: 'var(--color-p5x-element-fire)',
  activeCount: 2,
  active: [
    { key: 'mindscapeOuter', label: 'Mindscape · No Outer', remove: fn() },
    {
      key: 'rose',
      label: 'Skills · Rose-gated',
      icon: getItemIconUrl('/assets/persona-5-phantom-x/items/everlasting-incense.webp'),
      remove: fn(),
    },
  ],
  clear: fn(),
  open: fn(),
  editor: null,
};

export const FilterChips: Story = {
  args: {
    ...baseArgs,
    title: 'Persona 5: The Phantom X',
    subtitle: 'Track your phantom thieves and build parties.',
    filters: p5xFilters,
  },
};

/** The Filters dialog open over the roster: draft matrix + match count footer. */
export const FilterEditorOpen: Story = {
  args: {
    ...baseArgs,
    title: 'Persona 5: The Phantom X',
    subtitle: 'Track your phantom thieves and build parties.',
    filters: {
      ...p5xFilters,
      editor: {
        rows: p5xRows,
        matchCount: 12,
        total: 40,
        reset: fn(),
        apply: fn(),
        cancel: fn(),
      },
    },
  },
};

export const LineupsTabActive: Story = {
  args: {
    ...baseArgs,
    view: 'second',
  },
};

/** Roster-modality pages pass a third view: the Priority tab. */
export const ThirdViewActive: Story = {
  args: {
    ...baseArgs,
    view: 'third',
    thirdViewLabel: 'Priority',
    thirdView: (
      <div className="empty-state">
        <p>Nothing left to build. Every lineup member is finished.</p>
      </div>
    ),
  },
};

export const SavingInProgress: Story = {
  args: {
    ...baseArgs,
    pendingSaveCount: 1,
  },
};
