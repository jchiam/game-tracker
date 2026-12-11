import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { getItemIconUrl } from '@/lib/imagekit';

// Gate item icon led before a filter chip's text (decorative; see gate-item-icons).
const PASS_ICON = getItemIconUrl('/assets/zenless-zone-zero/items/hamster-cage-pass.webp');

const meta = {
  title: 'Design System/Control Patterns',
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const LevelSlider: Story = {
  render: () => (
    <div style={{ maxWidth: 300 }}>
      <input
        type="range"
        className="level-slider"
        defaultValue={55}
        min={1}
        max={90}
        style={{
          background: `linear-gradient(to right, var(--color-brand-primary) ${((55 - 1) / (90 - 1)) * 100}%, rgba(255,255,255,0.1) ${((55 - 1) / (90 - 1)) * 100}%)`,
        }}
      />
    </div>
  ),
};

export const SpinnerDots: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
      <div className="spinner-dot"></div>
      <div className="spinner-dot"></div>
      <div className="spinner-dot"></div>
    </div>
  ),
};

export const StatChips: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <span className="stat-chip">Lv 60</span>
      <span className="stat-chip">P5</span>
      <span className="stat-chip">R15</span>
      <span className="stat-chip">E4</span>
      <span className="stat-chip">S1</span>
    </div>
  ),
};

export const FilterChips: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
      {/* Roster filter editor matrix (rendered inside the Filters dialog). `.filter-chip` base lives in
          controls.css; hover/active accent comes from the `--filter-chip-accent`
          custom property each page sets on its `.filter-row`. The row is a
          facet matrix: labelled `any` / `one` rows plus unlabelled bare rows;
          an exclusive `any` chip is divided from the siblings it excludes. */}
      <div
        className="filter-row"
        style={{ '--filter-chip-accent': 'var(--color-p5x-element-fire)' } as CSSProperties}
      >
        <div className="filter-facet" role="group" aria-label="Weapon">
          <span className="filter-facet-label" aria-hidden="true">
            Weapon
          </span>
          <div className="filter-facet-chips mode-any">
            <button className="filter-chip active" aria-pressed="true">
              Sub-5★
            </button>
            <button className="filter-chip" aria-pressed="false">
              Under Lv 80
            </button>
          </div>
        </div>
        <div className="filter-facet" role="group" aria-label="Mindscape">
          <span className="filter-facet-label" aria-hidden="true">
            Mindscape
          </span>
          <div className="filter-facet-chips mode-one">
            <button className="filter-chip active" aria-pressed="true">
              No Outer
            </button>
            <button className="filter-chip" aria-pressed="false">
              No Inner
            </button>
          </div>
        </div>
      </div>
      {/* Summary bar — the only filter UI inline on a roster page: the
          Filters button (applied count) opens the editor dialog; one removable
          facet-labelled pill per applied chip; Clear. */}
      <div
        className="filter-bar"
        style={{ '--filter-chip-accent': 'var(--color-p5x-element-fire)' } as CSSProperties}
      >
        <button className="filter-chip filter-open-btn" aria-haspopup="dialog">
          Filters
          <span className="filter-open-count">2</span>
        </button>
        <button
          className="filter-chip active filter-summary"
          aria-label="Remove filter Weapon · Sub-5★"
        >
          Weapon · Sub-5★
          <span className="filter-summary-x" aria-hidden="true">
            ×
          </span>
        </button>
        <button
          className="filter-chip active filter-summary"
          aria-label="Remove filter Mindscape · No Outer"
        >
          Mindscape · No Outer
          <span className="filter-summary-x" aria-hidden="true">
            ×
          </span>
        </button>
        <button className="filter-clear-btn">Clear</button>
      </div>
      {/* Summary bar with nothing applied: just the Filters button. */}
      <div
        className="filter-bar"
        style={{ '--filter-chip-accent': 'var(--color-brand-primary)' } as CSSProperties}
      >
        <button className="filter-chip filter-open-btn" aria-haspopup="dialog">
          Filters
        </button>
      </div>
      {/* Filter editor footer (inside `.modal-footer`): the draft's match
          count, then Reset · Cancel · Apply. */}
      <div className="modal-footer">
        <div className="filter-editor-footer">
          <span className="filter-editor-count">12 of 40 match</span>
          <button className="filter-clear-btn">Reset</button>
          <button className="btn secondary-action">Cancel</button>
          <button className="btn primary-action">Apply</button>
        </div>
      </div>
      <div
        className="filter-row"
        style={{ '--filter-chip-accent': 'var(--color-r1999-accent)' } as CSSProperties}
      >
        <div className="filter-facet" role="group" aria-label="Psychube">
          <span className="filter-facet-label" aria-hidden="true">
            Psychube
          </span>
          <div className="filter-facet-chips mode-any">
            <button className="filter-chip" aria-pressed="false">
              None equipped
            </button>
            <span className="filter-facet-divider" role="separator" aria-orientation="vertical" />
            <button className="filter-chip active" aria-pressed="true">
              Under Lv 60
            </button>
            <button className="filter-chip" aria-pressed="false">
              Under A5
            </button>
          </div>
        </div>
      </div>
      <div
        className="filter-row"
        style={{ '--filter-chip-accent': 'var(--color-brand-primary)' } as CSSProperties}
      >
        <div className="filter-facet is-unlabelled">
          <div className="filter-facet-chips mode-any">
            <button className="filter-chip" aria-pressed="false">
              <img className="filter-chip-icon" src={PASS_ICON} alt="" />
              Pass-gated
            </button>
            <button className="filter-chip active" aria-pressed="true">
              <img className="filter-chip-icon" src={PASS_ICON} alt="" />
              Pass-gated (active)
            </button>
          </div>
        </div>
      </div>
    </div>
  ),
};

export const ActionButtons: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
      {/* `.btn` is the opt-in styled base (glass gradient, shimmer, hover
          lift); bare <button> only gets the minimal reset from index.css. */}
      <button className="btn">Default .btn</button>
      <button className="btn primary-action">Primary action</button>
      <button className="btn secondary-action">Secondary action</button>
      <button className="btn secondary-action danger">Danger</button>
    </div>
  ),
};

export const ToggleButtons: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: 400 }}>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button className="toggle-btn active">Portrait</button>
        <button className="toggle-btn">Euphoria</button>
        <button className="toggle-btn">Awakening</button>
      </div>
      {/* .compact — dense rows (arc tier, amplification) */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button className="toggle-btn compact active">A1</button>
        <button className="toggle-btn compact">A2</button>
        <button className="toggle-btn compact">A3</button>
        <button className="toggle-btn compact">A4</button>
        <button className="toggle-btn compact">A5</button>
      </div>
    </div>
  ),
};

export const Stepper: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: 400 }}>
      {/* .stepper — bounded integer control (copies of a collectible) */}
      <div className="stepper" role="group" aria-label="Sealed">
        <span className="stepper-label">Sealed</span>
        <button className="stepper-btn" aria-label="Decrease Sealed">
          −
        </button>
        <span className="stepper-value">1</span>
        <button className="stepper-btn" aria-label="Increase Sealed">
          +
        </button>
      </div>
      {/* .compact — dense rows; decrement disabled at the lower bound */}
      <div className="stepper compact" role="group" aria-label="Loose">
        <span className="stepper-label">Loose</span>
        <button className="stepper-btn" aria-label="Decrease Loose" disabled>
          −
        </button>
        <span className="stepper-value">0</span>
        <button className="stepper-btn" aria-label="Increase Loose">
          +
        </button>
      </div>
    </div>
  ),
};

export const EquipSlotCard: Story = {
  render: () => (
    <div style={{ maxWidth: 360, display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Per-slot grouping card used by multi-slot equipment editor modals
          (HSR relics, P5X revelations). Gated controls dim via .is-gated. */}
      <div className="equip-slot-card">
        <div className="equip-slot-header">Body</div>
        <div className="form-group">
          <label>Set</label>
          <select className="game-select" defaultValue="">
            <option value="">-- No Set --</option>
            <option value="genius">Genius of Brilliant Stars</option>
          </select>
        </div>
        <div className="form-group is-gated">
          <label>Main Stat</label>
          <select className="game-select" disabled>
            <option>-- No Main Stat --</option>
          </select>
        </div>
      </div>
      <div className="equip-slot-card">
        <div className="equip-slot-header">Head</div>
        <div className="form-group">
          <label>Main Stat</label>
          <span className="readonly-stat">HP (Fixed)</span>
        </div>
      </div>
    </div>
  ),
};

export const GameSelect: Story = {
  render: () => (
    <div style={{ maxWidth: 250 }}>
      <select className="game-select" defaultValue="resonance">
        <option value="resonance">Resonance</option>
        <option value="insight">Insight</option>
        <option value="amplification">Amplification</option>
      </select>
    </div>
  ),
};
