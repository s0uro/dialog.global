import { useEffect, useRef } from 'react';

/**
 * Very subtle vertical parallax for a few decorative or product visuals. One passive scroll
 * listener per element, throttled to animation frames, transform only. Disabled for
 * prefers-reduced-motion and below 1024 px, where it would cost more than it adds.
 */
export function useParallax<T extends HTMLElement>(speed = 0.08) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof window.matchMedia !== 'function') return;
    const allowed = window.matchMedia(
      '(prefers-reduced-motion: no-preference) and (min-width: 1024px)',
    );
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
      element.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const start = () => {
      window.addEventListener('scroll', onScroll, { passive: true });
      update();
    };
    const stop = () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      frame = 0;
      element.style.transform = '';
    };
    const onChange = () => (allowed.matches ? start() : stop());

    onChange();
    allowed.addEventListener('change', onChange);
    return () => {
      allowed.removeEventListener('change', onChange);
      stop();
    };
  }, [speed]);

  return ref;
}
