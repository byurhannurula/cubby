'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { attempt } from '@/lib/attempt';

const PAUSE_MS = 700;

type State = 'idle' | 'saving' | 'saved' | 'failed';

/**
 * Saves a text after a short pause in typing, and at once when the field is
 * left or closed.
 */
export function useAutosave(
  initial: string,
  save: (text: string) => Promise<unknown>,
) {
  const [state, setState] = useState<State>('idle');
  const latest = useRef(initial);
  const stored = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = async () => {
    clearTimeout(timer.current);
    const text = latest.current;
    if (text === stored.current) return;
    const before = stored.current;
    stored.current = text;
    setState('saving');
    const ok = await attempt(() => save(text));
    // The next key press or leaving the field tries again.
    if (!ok && stored.current === text) stored.current = before;
    if (latest.current === text) setState(ok ? 'saved' : 'failed');
  };

  const flushNow = useEffectEvent(() => void flush());
  useEffect(() => {
    // A phone can close the app without any other event.
    const onHide = () => document.hidden && flushNow();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flushNow();
    };
  }, []);

  const change = (text: string) => {
    latest.current = text;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), PAUSE_MS);
  };

  return { state, change, flush };
}
