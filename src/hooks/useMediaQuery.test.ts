import { describe, it, expect, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { mockMatchMedia } from '@/test/mocks/matchMedia';

describe('useMediaQuery', () => {
  let media: ReturnType<typeof mockMatchMedia> | undefined;
  afterEach(() => media?.restore());

  it('reports no match where matchMedia is missing', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 640px)'));
    expect(result.current).toBe(false);
  });

  it('reports the initial match', () => {
    media = mockMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery('(max-width: 640px)'));
    expect(result.current).toBe(true);
  });

  it('re-renders when the match changes', () => {
    media = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery('(max-width: 640px)'));
    expect(result.current).toBe(false);
    act(() => media!.setMatches(true));
    expect(result.current).toBe(true);
  });

  it('removes its listener on unmount', () => {
    media = mockMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(max-width: 640px)'));
    expect(media.listenerCount()).toBe(1);
    unmount();
    expect(media.listenerCount()).toBe(0);
  });
});
