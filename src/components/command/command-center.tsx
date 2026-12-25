'use client';

import { SearchIcon } from 'lucide-react';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

import { CommandResults } from './command-results';

const OpenCenter = createContext<() => void>(() => {});

export const useCommandCenter = () => use(OpenCenter);

/** Search and every action of the app, on Cmd+K, Ctrl+K or "/". */
export function CommandCenter({
  counts,
  children,
}: {
  /** Items per category. */
  counts: Record<string, number>;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea');
      const shortcut = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if (!shortcut && (e.key !== '/' || typing)) return;
      e.preventDefault();
      setOpen((was) => (shortcut ? !was : true));
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <OpenCenter value={show}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          // On touch, dialogs focus themselves; here the keyboard is wanted.
          initialFocus={input}
          className="top-0 left-0 h-dvh max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none p-0 pt-[env(safe-area-inset-top)] sm:top-[12vh] sm:left-1/2 sm:h-auto sm:max-w-2xl sm:-translate-x-1/2 sm:rounded-xl sm:pt-0"
        >
          <DialogTitle className="sr-only">Search and commands</DialogTitle>
          <DialogDescription className="sr-only">
            Type to find items, values and categories, or choose an action.
          </DialogDescription>
          <CommandResults
            counts={counts}
            input={input}
            close={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </OpenCenter>
  );
}

/** The search box of the sidebar: it opens the command center. */
export function SearchButton() {
  const open = useCommandCenter();
  return (
    <button
      type="button"
      onClick={open}
      className="flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-background px-2.5 text-sm text-muted-foreground hover:border-foreground/30"
    >
      <SearchIcon className="size-4" aria-hidden />
      <span className="flex-1 text-left">Search</span>
      <kbd className="font-sans text-xs" title="Cmd+K or Ctrl+K">
        ⌘K
      </kbd>
    </button>
  );
}
