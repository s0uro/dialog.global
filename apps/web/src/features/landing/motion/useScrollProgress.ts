import { useEffect, useLayoutEffect, useRef } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface ScrollProgressOptions {
  /** Viewport fraction where progress is 0, measured at the element's top (1 = bottom edge). */
  start?: number;
  /** Viewport fraction where progress reaches 1 (may be negative: above the viewport). */
  end?: number;
}

/**
 * Writes the element's scroll progress (0 → 1) to the CSS custom property --p, so CSS can map
 * it to transforms or clip-paths. One passive, rAF-throttled scroll listener that runs only
 * while the element is near the viewport (IntersectionObserver). With prefers-reduced-motion
 * nothing is written and the CSS falls back to the resting state.
 */
export function useScrollProgress<T extends HTMLElement>({
  start = 1,
  end = 0.3,
}: ScrollProgressOptions = {}) {
  const ref = useRef<T>(null);

  useIsoLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof window.matchMedia !== 'function') return;
    if (typeof IntersectionObserver === 'undefined') return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let frame = 0;
    let listening = false;

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const top = element.getBoundingClientRect().top;
      const raw = (vh * start - top) / (vh * (start - end));
      const p = Math.min(1, Math.max(0, raw));
      element.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const listen = (on: boolean) => {
      if (on === listening) return;
      listening = on;
      if (on) {
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
      } else {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => listen(Boolean(entry?.isIntersecting) && motion.matches),
      { rootMargin: '25% 0px 25% 0px' },
    );
    const onMotionChange = () => {
      if (motion.matches) {
        update();
        observer.observe(element);
      } else {
        observer.disconnect();
        listen(false);
        element.style.removeProperty('--p');
      }
    };

    onMotionChange();
    motion.addEventListener('change', onMotionChange);
    return () => {
      motion.removeEventListener('change', onMotionChange);
      observer.disconnect();
      listen(false);
    };
  }, [start, end]);

  return ref;
}
