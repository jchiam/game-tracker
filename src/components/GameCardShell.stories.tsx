import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';
import { BuildReadout } from './BuildReadout';
import { GameCardShell } from './GameCardShell';
import { GameBadge } from './GameBadge';
import { ProgressSection } from './ProgressSection';
import { StatChip } from './StatChip';

const meta = {
  title: 'Components/GameCardShell',
  component: GameCardShell,
  tags: ['autodocs'],
  args: {
    name: 'Acheron',
    imageUrl: 'https://picsum.photos/seed/gamecard/250/250',
    entityNoun: 'Character',
    isFavorited: false,
    onToggleFavorite: fn(),
    onRemove: fn(),
    badges: (
      <>
        <GameBadge label="Thunder" variant="element" modifier="thunder" />
        <GameBadge label="Nihility" variant="path" modifier="nihility" />
      </>
    ),
    summaryStats: (
      <>
        <StatChip label="Lv 60" />
        <StatChip label="Traces ✓" />
        <StatChip label="Relics 4/6" />
      </>
    ),
    summaryLine: <span>Passerby 4 · Streetwise 2</span>,
    editBody: (
      <>
        <ProgressSection label="Level" value="60 / 80">
          <input type="range" min={1} max={80} defaultValue={60} style={{ width: '100%' }} />
        </ProgressSection>
        <ProgressSection label="Notes">
          <span>Any game-specific edit sections go in this slot.</span>
        </ProgressSection>
      </>
    ),
  },
  decorators: [
    (Story, { parameters }) => (
      <div style={{ maxWidth: (parameters.cardWidth as string | undefined) ?? '320px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GameCardShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * Opened from the Priority view: the card renders collapsed, then expands into
 * edit mode on its own after `AUTO_EDIT_DELAY_MS`. Toggle `autoEdit` off and
 * on in Controls to replay it; collapsing by hand is not undone.
 */
export const AutoEdit: Story = {
  args: {
    autoEdit: true,
  },
};

/**
 * Shown in the compact roster's card sheet: the card opens straight into edit
 * mode, and its done toggle closes the sheet (`onEditCommit`). Remove leaves
 * the header and becomes a full-width "Remove {name}" control at the end of
 * the edit body, away from the sheet's close ✕. Rendered at phone width: the
 * header's height follows its width at 4:3, so the portrait keeps its top three
 * quarters at any sheet width.
 */
export const InSheet: Story = {
  args: {
    inSheet: true,
  },
  parameters: {
    cardWidth: '390px',
  },
};

/** The card sheet's remove control after its first press: it reads "Remove {name}?". */
export const InSheetRemoveConfirming: Story = {
  args: {
    inSheet: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Remove / }));
  },
};

/**
 * The remove control after its first press: armed, it reads "Remove?" in the
 * danger treatment. A second press removes; a press elsewhere, Escape, or
 * about three seconds returns it to ✕.
 */
export const RemoveConfirming: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Remove / }));
  },
};

export const Favorited: Story = {
  args: {
    isFavorited: true,
  },
};

export const WithHeaderExtra: Story = {
  args: {
    headerExtra: (
      <div
        style={{
          padding: '2px 8px',
          borderRadius: '999px',
          border: '1px solid currentColor',
          fontSize: '0.75rem',
        }}
      >
        92.5%
      </div>
    ),
  },
};

/**
 * The fullest header at phone width: the longest path badge and a build readout
 * whose missing-target marker wraps must not overlap.
 */
export const CompletionAndScore: Story = {
  args: {
    badges: (
      <>
        <GameBadge label="Imaginary" variant="element" modifier="imaginary" />
        <GameBadge label="Remembrance" variant="path" modifier="remembrance" />
        <GameBadge label="Great Sword" variant="ae-weapon" modifier="great-sword" />
      </>
    ),
    headerExtra: (
      <BuildReadout
        completion={{
          percent: 100,
          missingTargets: ['Memory Fragment'],
          noTargetSet: false,
          parts: [],
        }}
        score={100}
      />
    ),
    completion: { percent: 100, missingTargets: [], noTargetSet: false, parts: [] },
  },
};

/** The anodized temper edge — a 3px crown coloured by the entity's completion on
 * the investment ramp. A card without completion renders no edge. */
export const WithTemperEdge: Story = {
  args: {
    completion: { percent: 92, missingTargets: [], noTargetSet: false, parts: [] },
  },
};

/** The completion breakdown, opened at the top of the edit view. */
export const BreakdownOpen: Story = {
  args: {
    inSheet: true,
    completion: {
      percent: 72.5,
      missingTargets: [],
      noTargetSet: false,
      parts: [
        { id: 'level', label: 'Level', earned: 20, possible: 20, hasTarget: true },
        { id: 'traces', label: 'Traces', earned: 0, possible: 20, hasTarget: true },
        { id: 'cone', label: 'Light Cone level', earned: 22.5, possible: 22.5, hasTarget: true },
        { id: 'relics', label: 'Relic score', earned: 30, possible: 37.5, hasTarget: true },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Complete / }));
  },
};

/** An array `summaryLine` renders one `.game-card-static-line` per entry, each
 * independently ellipsized — used when a card digests two equipment kinds
 * (e.g. HSR Light Cone + relic sets). */
export const MultiLineSummary: Story = {
  args: {
    summaryLine: [
      <span key="cone">Along the Passing Shore · Lv 80 · S1</span>,
      <span key="relics">Passerby 4 · Streetwise 2</span>,
    ],
  },
};

export const EmptySummaryLine: Story = {
  args: {
    summaryLine: <span>&mdash;</span>,
    summaryStats: (
      <>
        <StatChip label="Lv 1" />
        <StatChip label="Traces ✗" />
        <StatChip label="Relics 0/6" />
      </>
    ),
  },
};
