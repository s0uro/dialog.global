import { useCallback, useEffect, useState } from 'react';
import { useInView } from '../motion/useInView.ts';

export interface EntryDemoState {
  /** before: the dashboard before the entry; open: the entry panel is shown; saved: updated. */
  phase: 'before' | 'open' | 'saved';
  typed: string;
  contextSelected: boolean;
  pressing: boolean;
  toast: boolean;
  /** Briefly true after saving, to highlight the values that changed. */
  justSaved: boolean;
}

const initial: EntryDemoState = {
  phase: 'before',
  typed: '',
  contextSelected: false,
  pressing: false,
  toast: false,
  justSaved: false,
};

export const finalEntryState: EntryDemoState = {
  ...initial,
  phase: 'saved',
  typed: '112',
  contextSelected: true,
};

const timeline: [number, Partial<EntryDemoState>][] = [
  [0, { phase: 'open' }],
  [600, { typed: '1' }],
  [850, { typed: '11' }],
  [1100, { typed: '112' }],
  [1650, { contextSelected: true }],
  [2300, { pressing: true }],
  [2600, { phase: 'saved', pressing: false, toast: true, justSaved: true }],
  [4600, { toast: false }],
  [5200, { justSaved: false }],
];

const reducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Plays an EXAMPLE manual glucose entry once, when the dashboard is in view: the panel opens,
 * a value is typed, a context chosen, Save pressed, and the dashboard updates. With reduced
 * motion the final state is shown without animation. `replay` runs it again.
 */
export function useEntryDemo() {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.35 });
  const [run, setRun] = useState(0);
  const [state, setState] = useState<EntryDemoState>(initial);
  const [reduced] = useState(reducedMotion);

  useEffect(() => {
    if (!inView || reduced) return;
    // The first run waits for the hero entrance to finish.
    const start = run === 0 ? 1800 : 500;
    const timers = timeline.map(([at, patch]) =>
      setTimeout(() => setState((s) => ({ ...s, ...patch })), start + at),
    );
    return () => timers.forEach(clearTimeout);
  }, [inView, run, reduced]);

  const replay = useCallback(() => {
    setState(initial);
    setRun((r) => r + 1);
  }, []);

  const shown = reduced ? finalEntryState : state;
  return {
    ref,
    state: shown,
    replay,
    playing: shown.phase !== 'saved' || shown.toast,
  };
}
