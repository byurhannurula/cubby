'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { createContext, use, useCallback, useMemo, useState } from 'react';

import { toIsoDay } from '@/lib/dates';

type PanelView =
  | { kind: 'item'; id: number; part: number | null }
  | { kind: 'add'; name: string; link: string };

type Opened = { view: PanelView; today: string };

type Panel = {
  view: PanelView | null;
  /** The day it was opened, for the date fields. */
  today: string;
  openItem: (id: number, part?: number) => void;
  openAdd: (prefill?: { name?: string; link?: string }) => void;
  close: () => void;
};

const PanelContext = createContext<Panel | null>(null);

/**
 * Which item is open is plain state, not part of the address: a new address
 * would make the server send the whole inventory again on every click.
 */
export function PanelProvider({ children }: { children: React.ReactNode }) {
  const location = `${usePathname()}?${useSearchParams()}`;
  const [shownAt, setShownAt] = useState(location);
  const [opened, setOpened] = useState<Opened | null>(null);
  // Going to another page or filter closes the panel for good.
  if (shownAt !== location) {
    setShownAt(location);
    setOpened(null);
  }

  // Stable, so the memoised cards are not drawn again.
  const open = useCallback(
    (view: PanelView) => setOpened({ view, today: toIsoDay(new Date()) }),
    [],
  );
  const openItem = useCallback(
    (id: number, part?: number) =>
      open({ kind: 'item', id, part: part ?? null }),
    [open],
  );
  const openAdd = useCallback(
    ({ name = '', link = '' }: { name?: string; link?: string } = {}) =>
      open({ kind: 'add', name, link }),
    [open],
  );
  const close = useCallback(() => setOpened(null), []);

  const value = useMemo(
    () => ({
      view: opened?.view ?? null,
      today: opened?.today ?? '',
      openItem,
      openAdd,
      close,
    }),
    [opened, openItem, openAdd, close],
  );
  return <PanelContext value={value}>{children}</PanelContext>;
}

export function usePanel(): Panel {
  const panel = use(PanelContext);
  if (!panel) throw new Error('usePanel needs a PanelProvider');
  return panel;
}
