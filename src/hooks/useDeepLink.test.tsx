import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { entityLink, priorityLink, useDeepLink } from '@/hooks/useDeepLink';

const kafka = { id: 'kafka', name: 'Kafka' };

function setup(url: string, ready = true) {
  const openEntity = vi.fn();
  const openPriority = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  const hook = renderHook(
    ({ isReady }: { isReady: boolean }) => {
      useDeepLink({ ready: isReady, trackedEntities: [kafka], openEntity, openPriority });
      return useLocation();
    },
    { wrapper, initialProps: { isReady: ready } },
  );
  return { ...hook, openEntity, openPriority };
}

describe('useDeepLink', () => {
  it('builds links with encoded ids', () => {
    expect(entityLink('/honkai-star-rail', 'a b')).toBe('/honkai-star-rail?open=a+b');
    expect(priorityLink('/zenless-zone-zero')).toBe('/zenless-zone-zero?view=priority');
  });

  it('opens the named entity once the data settles, then clears the address', () => {
    const { result, rerender, openEntity } = setup('/hsr?open=kafka', false);
    expect(openEntity).not.toHaveBeenCalled();
    expect(result.current.search).toBe('?open=kafka');
    rerender({ isReady: true });
    expect(openEntity).toHaveBeenCalledExactlyOnceWith(kafka);
    expect(result.current.search).toBe('');
    rerender({ isReady: true });
    expect(openEntity).toHaveBeenCalledTimes(1);
  });

  it('ignores an id that names no tracked entity, and still clears it', () => {
    const { result, openEntity, openPriority } = setup('/hsr?open=ghost');
    expect(openEntity).not.toHaveBeenCalled();
    expect(openPriority).not.toHaveBeenCalled();
    expect(result.current.search).toBe('');
  });

  it('shows the Priority view for view=priority and keeps other parameters', () => {
    const { result, openPriority } = setup('/hsr?view=priority&x=1');
    expect(openPriority).toHaveBeenCalledOnce();
    expect(result.current.search).toBe('?x=1');
  });

  it('does nothing without its parameters', () => {
    const { result, openEntity, openPriority } = setup('/hsr?x=1');
    expect(openEntity).not.toHaveBeenCalled();
    expect(openPriority).not.toHaveBeenCalled();
    expect(result.current.search).toBe('?x=1');
  });
});
