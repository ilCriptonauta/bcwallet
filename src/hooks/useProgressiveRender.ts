import { useEffect, useRef, useState } from 'react';

interface UseProgressiveRenderOptions {
  totalCount: number;
  initialCount?: number;
  step?: number;
  resetKey?: string | number | null;
}

/**
 * Progressively expands the number of rendered cards as the user scrolls near the sentinel,
 * keeping DOM size small and scrolling smooth at 60–120fps even for wallets with 500+ NFTs.
 */
export function useProgressiveRender({
  totalCount,
  initialCount = 48,
  step = 48,
  resetKey,
}: UseProgressiveRenderOptions) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [resetKey, initialCount]);

  const hasMore = visibleCount < totalCount;

  useEffect(() => {
    if (!hasMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + step, totalCount));
        }
      },
      { rootMargin: '400px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, step, totalCount]);

  return {
    visibleCount: Math.min(visibleCount, totalCount),
    hasMore,
    sentinelRef,
  };
}
