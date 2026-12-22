import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { FreshnessBar } from '@/components/FreshnessBar';
import { combineFreshness, formatAge, FRESH } from '@/lib/freshness';

const bar = () => document.querySelector('.freshness-bar') as HTMLElement;

describe('FreshnessBar', () => {
  it('shows only "Refreshing…" when the copy has no age (fetched before auth settled)', () => {
    render(<FreshnessBar freshness={{ status: 'cached', updatedAt: null }} onRetry={vi.fn()} />);
    expect(bar()).toHaveTextContent('Refreshing…');
    expect(bar()).not.toHaveTextContent('Updated');
  });

  it('is a polite live region', () => {
    render(<FreshnessBar freshness={FRESH} onRetry={vi.fn()} />);
    expect(bar()).toHaveAttribute('aria-live', 'polite');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows the age and Refreshing while a cached copy refetches', () => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * 60_000);
    render(
      <FreshnessBar freshness={{ status: 'cached', updatedAt: 7 * 60_000 }} onRetry={vi.fn()} />,
    );
    expect(bar()).toHaveTextContent('Updated 3 m ago');
    expect(bar()).toHaveTextContent('Refreshing…');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  it('re-renders the age as time passes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * 60_000);
    render(
      <FreshnessBar freshness={{ status: 'cached', updatedAt: 10 * 60_000 }} onRetry={vi.fn()} />,
    );
    expect(bar()).toHaveTextContent('Updated just now');
    act(() => {
      vi.advanceTimersByTime(2 * 60_000);
    });
    expect(bar()).toHaveTextContent('Updated 2 m ago');
  });

  it('offers Retry after a failed refresh', () => {
    const onRetry = vi.fn();
    render(
      <FreshnessBar
        freshness={{ status: 'cached-error', updatedAt: Date.now() }}
        onRetry={onRetry}
      />,
    );
    expect(bar()).toHaveTextContent("Couldn't refresh");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders an empty live region when fresh', () => {
    render(<FreshnessBar freshness={FRESH} onRetry={vi.fn()} />);
    expect(bar()).toBeEmptyDOMElement();
  });
});

describe('freshness helpers', () => {
  it('combines an unknown age with a known one as the known age', () => {
    expect(
      combineFreshness(
        { status: 'cached', updatedAt: 1000 },
        { status: 'cached', updatedAt: null },
      ),
    ).toEqual({ status: 'cached', updatedAt: 1000 });
    expect(combineFreshness({ status: 'cached', updatedAt: null }, FRESH)).toEqual({
      status: 'cached',
      updatedAt: null,
    });
  });

  it('formats ages', () => {
    expect(formatAge(-5)).toBe('just now');
    expect(formatAge(59_000)).toBe('just now');
    expect(formatAge(3 * 60_000)).toBe('3 m ago');
    expect(formatAge(2 * 3_600_000)).toBe('2 h ago');
    expect(formatAge(4 * 86_400_000)).toBe('4 d ago');
  });

  it('combines to the worst status and the oldest copy', () => {
    expect(combineFreshness(FRESH, FRESH)).toEqual(FRESH);
    expect(
      combineFreshness({ status: 'cached', updatedAt: 200 }, { status: 'cached', updatedAt: 100 }),
    ).toEqual({ status: 'cached', updatedAt: 100 });
    expect(
      combineFreshness(
        { status: 'cached', updatedAt: 200 },
        { status: 'cached-error', updatedAt: 300 },
      ),
    ).toEqual({ status: 'cached-error', updatedAt: 200 });
    expect(combineFreshness(FRESH, { status: 'cached', updatedAt: 5 })).toEqual({
      status: 'cached',
      updatedAt: 5,
    });
  });
});
