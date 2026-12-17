import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

/* ─── Helper: read computed CSS variable ─── */
function getVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/* ─── Shared layout styles ─── */
const pageStyle: React.CSSProperties = {
  background: '#0e1014',
  padding: '32px',
  fontFamily: "'Segoe UI', system-ui, sans-serif",
  color: '#e9e4d8',
  minHeight: '100vh',
};

const sectionStyle: React.CSSProperties = {
  marginBottom: '48px',
};

const headingStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 700,
  marginBottom: '16px',
  color: 'var(--color-temper-gold)',
};

const subheadingStyle: React.CSSProperties = {
  fontSize: '1.1rem',
  fontWeight: 600,
  marginBottom: '12px',
  marginTop: '24px',
  color: '#b3ad9e',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: '12px',
};

/* ─── Color Swatch ─── */
interface SwatchProps {
  variable: string;
}

function Swatch({ variable }: SwatchProps) {
  const [value, setValue] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(getVar(variable));
  }, [variable]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px',
        borderRadius: '6px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '4px',
          backgroundColor: `var(${variable})`,
          border: '1px solid rgba(255,255,255,0.15)',
          flexShrink: 0,
        }}
      />
      <div style={{ overflow: 'hidden' }}>
        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: 500,
            color: '#e9e4d8',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {variable}
        </div>
        <div
          style={{
            fontSize: '0.7rem',
            color: '#b3ad9e',
            fontFamily: 'monospace',
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

/* ─── Color Group ─── */
interface ColorGroupProps {
  label: string;
  variables: string[];
}

function ColorGroup({ label, variables }: ColorGroupProps) {
  return (
    <div>
      <h3 style={subheadingStyle}>{label}</h3>
      <div style={gridStyle}>
        {variables.map((v) => (
          <Swatch key={v} variable={v} />
        ))}
      </div>
    </div>
  );
}

/* ─── Colors Section ─── */
function ColorsSection() {
  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>Colors</h2>

      <ColorGroup
        label="Background"
        variables={[
          '--color-bg-base',
          '--color-bg-surface',
          '--color-bg-surface-hover',
          '--color-bg-elevated',
        ]}
      />

      <ColorGroup
        label="Text"
        variables={[
          '--color-text-primary',
          '--color-text-secondary',
          '--color-text-dim',
          '--color-text-on-primary',
        ]}
      />

      <ColorGroup
        label="Brand"
        variables={[
          '--color-brand-primary',
          '--color-brand-primary-glow',
          '--color-brand-primary-muted',
          '--color-brand-accent',
        ]}
      />

      <ColorGroup
        label="UI"
        variables={[
          '--color-ui-border',
          '--color-ui-border-strong',
          '--color-ui-danger',
          '--color-ui-danger-bg',
          '--color-ui-warning',
          '--color-ui-interactive-hover',
        ]}
      />

      <ColorGroup
        label="Input"
        variables={[
          '--color-input-surface',
          '--color-input-surface-focus',
          '--color-input-surface-subtle',
          '--color-focus-glow',
        ]}
      />

      <ColorGroup
        label="Game: Honkai Star Rail"
        variables={[
          '--color-hsr-element-lightning',
          '--color-hsr-element-fire',
          '--color-hsr-element-ice',
          '--color-hsr-element-quantum',
          '--color-hsr-element-wind',
          '--color-hsr-element-imaginary',
          '--color-hsr-element-physical',
        ]}
      />

      <ColorGroup
        label="Game: Reverse 1999"
        variables={[
          '--color-r1999-afflatus-plant',
          '--color-r1999-afflatus-star',
          '--color-r1999-afflatus-beast',
          '--color-r1999-afflatus-mineral',
          '--color-r1999-afflatus-intellect',
          '--color-r1999-afflatus-spirit',
          '--color-r1999-accent',
        ]}
      />

      <ColorGroup
        label="Game: Neverness to Everness"
        variables={[
          '--color-n2e-esper-anima',
          '--color-n2e-esper-chaos',
          '--color-n2e-esper-cosmos',
          '--color-n2e-esper-incantation',
          '--color-n2e-esper-lakshana',
          '--color-n2e-esper-psyche',
        ]}
      />

      <ColorGroup
        label="Game: Zenless Zone Zero"
        variables={[
          '--color-zzz-element-elec',
          '--color-zzz-element-physics',
          '--color-zzz-element-fire',
          '--color-zzz-element-ice',
          '--color-zzz-element-frost',
          '--color-zzz-element-ether',
          '--color-zzz-element-auric-ink',
          '--color-zzz-element-zhenzhen',
          '--color-zzz-element-wind',
          '--color-zzz-element-lumen',
          '--color-zzz-specialty-attack',
          '--color-zzz-specialty-stun',
          '--color-zzz-specialty-anomaly',
          '--color-zzz-specialty-support',
          '--color-zzz-specialty-defense',
          '--color-zzz-specialty-rupture',
          '--color-zzz-rarity-s',
          '--color-zzz-rarity-a',
        ]}
      />

      <ColorGroup
        label="Game: Chaos Zero Nightmare"
        variables={[
          '--color-czn-element-passion',
          '--color-czn-element-order',
          '--color-czn-element-justice',
          '--color-czn-element-void',
          '--color-czn-element-instinct',
          '--color-czn-class-striker',
          '--color-czn-class-vanguard',
          '--color-czn-class-ranger',
          '--color-czn-class-hunter',
          '--color-czn-class-psionic',
          '--color-czn-class-controller',
          '--color-czn-rarity5',
          '--color-czn-rarity4',
        ]}
      />

      <ColorGroup
        label="Game: Silver Palace"
        variables={[
          '--color-sp-attribute-ignis',
          '--color-sp-attribute-glacies',
          '--color-sp-attribute-fulmen',
          '--color-sp-attribute-gravitas',
          '--color-sp-attribute-radiatio',
          '--color-sp-attribute-alba',
          '--color-sp-attribute-ferrugo',
          '--color-sp-identity-hero',
          '--color-sp-identity-guardian',
          '--color-sp-identity-outlaw',
          '--color-sp-identity-victim',
          '--color-sp-identity-saviour',
          '--color-sp-identity-witness',
          '--color-sp-rarity5',
          '--color-sp-rarity4',
        ]}
      />

      <ColorGroup
        label="Tier"
        variables={['--color-tier-splus', '--color-tier-s', '--color-tier-a', '--color-tier-b']}
      />

      <ColorGroup
        label="Digimon (dgm) — product line, region, and status badges"
        variables={[
          '--color-dgm-line-digital-monster',
          '--color-dgm-line-pendulum',
          '--color-dgm-line-vital-bracelet',
          '--color-dgm-line-digivice',
          '--color-dgm-line-d3',
          '--color-dgm-line-d-ark',
          '--color-dgm-line-xros-loader',
          '--color-dgm-line-other',
          '--color-dgm-region-jp',
          '--color-dgm-region-na',
          '--color-dgm-region-eu',
          '--color-dgm-region-asia',
          '--color-dgm-status-owned',
          '--color-dgm-status-wishlist',
        ]}
      />

      <ColorGroup
        label="Selection Scenes (per-game header gradients + shared fade)"
        variables={[
          '--color-hsr-sel-start',
          '--color-hsr-sel-mid',
          '--color-r1999-sel-start',
          '--color-r1999-sel-mid',
          '--color-n2e-sel-start',
          '--color-n2e-sel-mid',
          '--color-ae-sel-start',
          '--color-ae-sel-mid',
          '--color-p5x-sel-start',
          '--color-p5x-sel-mid',
          '--color-zzz-sel-start',
          '--color-zzz-sel-mid',
          '--color-czn-sel-start',
          '--color-czn-sel-mid',
          '--color-sp-sel-start',
          '--color-sp-sel-mid',
          '--color-dgm-sel-start',
          '--color-dgm-sel-mid',
          '--color-bg-selection-fade',
        ]}
      />

      <ColorGroup
        label="Temper Ramp Anchors (brand — investment gradient)"
        variables={[
          '--color-temper-rust',
          '--color-temper-amber',
          '--color-temper-gold',
          '--color-temper-verdigris',
        ]}
      />

      <ColorGroup
        label="Score Grades (shared across games)"
        variables={[
          '--color-score-grade-s',
          '--color-score-grade-a',
          '--color-score-grade-b',
          '--color-score-grade-c',
          '--color-score-grade-d',
        ]}
      />

      <div>
        <h3 style={subheadingStyle}>Temper Ramp Gradient</h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', margin: '0 0 8px' }}>
          <code>--gradient-temper-ramp</code> — the canonical full-ramp gradient (anchors at
          0/33/67/100%, matching <code>COLOR_STOPS</code>). Used by rail surfaces like the
          ScoreBadge rail.
        </p>
        <div
          style={{
            height: '12px',
            borderRadius: 'var(--border-radius-full)',
            background: 'var(--gradient-temper-ramp)',
          }}
        />
      </div>
    </section>
  );
}

/* ─── Typography Section ─── */
function TypographySection() {
  const sizes = [
    { variable: '--typography-font-size-xs', label: 'xs', value: '0.7rem' },
    { variable: '--typography-font-size-sm', label: 'sm', value: '0.8rem' },
    { variable: '--typography-font-size-base', label: 'base', value: '0.9rem' },
    { variable: '--typography-font-size-md', label: 'md', value: '1rem' },
    { variable: '--typography-font-size-lg', label: 'lg', value: '1.1rem' },
    { variable: '--typography-font-size-xl', label: 'xl', value: '1.2rem' },
    { variable: '--typography-font-size-xl2', label: 'xl2', value: '1.25rem' },
    { variable: '--typography-font-size-2xl', label: '2xl', value: '1.5rem' },
    { variable: '--typography-font-size-3xl', label: '3xl', value: '1.8rem' },
    { variable: '--typography-font-size-4xl', label: '4xl', value: '2.2rem' },
    { variable: '--typography-font-size-5xl', label: '5xl', value: '3rem' },
    { variable: '--typography-font-size-display', label: 'display', value: '4rem' },
  ];

  const weights = [
    { label: 'normal', value: 400 },
    { label: 'medium', value: 500 },
    { label: 'semibold', value: 600 },
    { label: 'bold', value: 700 },
    { label: 'extrabold', value: 800 },
  ];

  const families = [
    {
      variable: '--typography-font-family-display',
      label: 'display',
      sample: 'ACHERON — RELICS · TARGET BUILD',
    },
    {
      variable: '--typography-font-family-base',
      label: 'base',
      sample: 'The quick brown fox jumps over the lazy dog',
    },
    {
      variable: '--typography-font-family-data',
      label: 'data',
      sample: '92% · Lv 80 · 30 / 50 / 70 / 90',
    },
  ];

  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>Typography</h2>

      <h3 style={subheadingStyle}>Font Families (roles)</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {families.map(({ variable, label, sample }) => (
          <div
            key={variable}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '16px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <span
              style={{
                fontFamily: `var(${variable})`,
                fontVariantNumeric: label === 'data' ? 'tabular-nums' : undefined,
                fontSize: '1.1rem',
                minWidth: '340px',
              }}
            >
              {sample}
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                color: '#b3ad9e',
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
              }}
            >
              {variable}
            </span>
          </div>
        ))}
      </div>

      <h3 style={subheadingStyle}>Font Sizes</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {sizes.map(({ variable, label: _label, value }) => (
          <div
            key={variable}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '16px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <span
              style={{
                fontSize: `var(${variable})`,
                fontWeight: 500,
                minWidth: '200px',
              }}
            >
              The quick brown fox
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                color: '#b3ad9e',
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
              }}
            >
              {variable} ({value})
            </span>
          </div>
        ))}
      </div>

      <h3 style={subheadingStyle}>Font Weights</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {weights.map(({ label, value }) => (
          <div
            key={label}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '16px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <span
              style={{
                fontSize: '1.1rem',
                fontWeight: value,
                minWidth: '200px',
              }}
            >
              The quick brown fox
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                color: '#b3ad9e',
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
              }}
            >
              {label} ({value})
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Spacing Section ─── */
function SpacingSection() {
  const spacings = [
    { variable: '--spacing-1', label: '1', value: '2px' },
    { variable: '--spacing-2', label: '2', value: '4px' },
    { variable: '--spacing-3', label: '3', value: '6px' },
    { variable: '--spacing-sm', label: 'sm', value: '8px' },
    { variable: '--spacing-5', label: '5', value: '10px' },
    { variable: '--spacing-6', label: '6', value: '12px' },
    { variable: '--spacing-md', label: 'md', value: '16px' },
    { variable: '--spacing-lg', label: 'lg', value: '24px' },
    { variable: '--spacing-xl', label: 'xl', value: '32px' },
    { variable: '--spacing-2xl', label: '2xl', value: '48px' },
    { variable: '--spacing-3xl', label: '3xl', value: '64px' },
  ];

  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>Spacing</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {spacings.map(({ variable, label: _label, value }) => (
          <div
            key={variable}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div
              style={{
                width: `var(${variable})`,
                height: '16px',
                backgroundColor: 'var(--color-temper-gold)',
                borderRadius: '2px',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: '0.75rem',
                color: '#b3ad9e',
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
              }}
            >
              {variable} ({value})
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Border Radius Section ─── */
function BorderRadiusSection() {
  const radii = [
    { variable: '--border-radius-xs', label: 'xs', value: '2px' },
    { variable: '--border-radius-sm', label: 'sm', value: '4px' },
    { variable: '--border-radius-md', label: 'md', value: '8px' },
    { variable: '--border-radius-badge', label: 'badge', value: '10px' },
    { variable: '--border-radius-lg', label: 'lg', value: '16px' },
    { variable: '--border-radius-xl', label: 'xl', value: '20px' },
    { variable: '--border-radius-full', label: 'full', value: '9999px' },
  ];

  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>Border Radius</h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: '16px',
        }}
      >
        {radii.map(({ variable, label: _label, value }) => (
          <div
            key={variable}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              padding: '16px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                backgroundColor: 'var(--color-temper-gold)',
                borderRadius: `var(${variable})`,
              }}
            />
            <span
              style={{
                fontSize: '0.75rem',
                color: '#e9e4d8',
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              {variable}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                color: '#b3ad9e',
                fontFamily: 'monospace',
              }}
            >
              {value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Shadows Section ─── */
function ShadowsSection() {
  const shadows = [
    { variable: '--shadow-sm', label: 'sm' },
    { variable: '--shadow-md', label: 'md' },
    { variable: '--shadow-lg', label: 'lg' },
    { variable: '--shadow-xl', label: 'xl' },
    { variable: '--shadow-glow-primary', label: 'glow-primary' },
    { variable: '--shadow-glow-sm', label: 'glow-sm' },
    { variable: '--shadow-inset-glow', label: 'inset-glow' },
    { variable: '--shadow-slider-track-inset', label: 'slider-track-inset' },
    { variable: '--shadow-modal', label: 'modal' },
    { variable: '--shadow-card-hover', label: 'card-hover' },
  ];

  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>Shadows</h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '24px',
        }}
      >
        {shadows.map(({ variable, label: _label }) => (
          <div
            key={variable}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '120px',
                height: '80px',
                backgroundColor: 'rgba(30, 30, 42, 0.9)',
                borderRadius: '8px',
                boxShadow: `var(${variable})`,
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            />
            <span
              style={{
                fontSize: '0.75rem',
                color: '#e9e4d8',
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              {variable}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Full Design Tokens Page ─── */
function DesignTokens() {
  return (
    <div style={pageStyle}>
      <h1
        style={{
          fontSize: '2rem',
          fontWeight: 800,
          marginBottom: '8px',
          color: '#e9e4d8',
        }}
      >
        Design Tokens
      </h1>
      <p
        style={{
          fontSize: '0.9rem',
          color: '#b3ad9e',
          marginBottom: '40px',
        }}
      >
        Visual reference for the Game Tracker design token system. All values are read from CSS
        custom properties at runtime.
      </p>
      <ColorsSection />
      <TypographySection />
      <SpacingSection />
      <BorderRadiusSection />
      <ShadowsSection />
    </div>
  );
}

/* ─── Storybook Meta ─── */
const meta = {
  title: 'Design System/Tokens',
  tags: ['autodocs'],
} satisfies Meta;

export default meta;

type Story = StoryObj;

export const Colors: Story = {
  render: () => (
    <div style={pageStyle}>
      <ColorsSection />
    </div>
  ),
};

export const Typography: Story = {
  render: () => (
    <div style={pageStyle}>
      <TypographySection />
    </div>
  ),
};

export const Spacing: Story = {
  render: () => (
    <div style={pageStyle}>
      <SpacingSection />
    </div>
  ),
};

export const BorderRadius: Story = {
  render: () => (
    <div style={pageStyle}>
      <BorderRadiusSection />
    </div>
  ),
};

export const Shadows: Story = {
  render: () => (
    <div style={pageStyle}>
      <ShadowsSection />
    </div>
  ),
};

export const AllTokens: Story = {
  render: () => <DesignTokens />,
};
