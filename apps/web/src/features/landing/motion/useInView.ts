import { useEffect, useRef, useState } from 'react';

/**
 * Reports once when an element first enters the viewport. Uses IntersectionObserver (no scroll
 * listeners). Where the API is unavailable (old browsers, jsdom) the content counts as visible
 * straight away, so nothing can stay hidden.
 */
export function useInView<T extends Element>(options?: {
  rootMargin?: string;
  threshold?: number;
}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const rootMargin = options?.rootMargin ?? '0px 0px -12% 0px';
  const threshold = options?.threshold ?? 0.15;

  useEffect(() => {
    const element = ref.current;
    if (!element || inView) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [inView, rootMargin, threshold]);

  return [ref, inView] as const;
}
