import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BuildReadout } from '@/components/BuildReadout';
import { getProgressStyle } from '@/utils/progressGradient';

interface Options {
  missingTargets?: string[];
  noTargetSet?: boolean;
  score?: number;
}

const show = (percent: number, { missingTargets = [], noTargetSet = false, score }: Options = {}) =>
  render(
    <BuildReadout completion={{ percent, missingTargets, noTargetSet, parts: [] }} score={score} />,
  ).container;

describe('BuildReadout', () => {
  it('names completion and the gear score, completion first', () => {
    expect(show(92.5, { score: 85 })).toHaveTextContent(/^Complete92%GearA85$/);
  });

  it('shows completion only for a game without a gear score', () => {
    expect(show(65)).toHaveTextContent(/^Complete65%$/);
  });

  it('rounds completion down', () => {
    show(99.8);
    expect(screen.getByText('99%')).toBeInTheDocument();
  });

  it('shows 100% when only floating-point error is missing', () => {
    show(99.99999999999999);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('colours completion by the investment gradient', () => {
    show(50);
    expect(screen.getByText('50%')).toHaveStyle({ color: getProgressStyle(50, 0, 100).color });
  });

  it('names a missing target beside a computed score', () => {
    const container = show(50, { missingTargets: ['relic'], score: 25 });
    expect(container).toHaveTextContent(/^Complete50%GearD25No relic target$/);
    expect(screen.getByRole('note')).toHaveTextContent('No relic target');
  });

  it('puts the marker in the badge place when no target is set', () => {
    const container = show(50, {
      missingTargets: ['Light Cone', 'relic'],
      noTargetSet: true,
      score: -1,
    });
    expect(container).toHaveTextContent(/^Complete50%GearNo target$/);
    expect(
      screen.getByRole('note', { name: 'Gear: No target set for Light Cone, relic' }),
    ).toBeInTheDocument();
  });

  it('names the target without a gear label in a game that does not score gear', () => {
    const container = show(90, { missingTargets: ['weapon'], noTargetSet: true });
    expect(container).toHaveTextContent(/^Complete90%No weapon target$/);
  });

  it('names the missing target when another is set but the score cannot be computed', () => {
    const container = show(40, { missingTargets: ['Light Cone'], score: -1 });
    expect(container).toHaveTextContent(/^Complete40%No Light Cone target$/);
  });

  it('shows completion only when targets are set and nothing is equipped', () => {
    expect(show(40, { score: -1 })).toHaveTextContent(/^Complete40%$/);
    expect(screen.queryByRole('note')).toBeNull();
  });
});
