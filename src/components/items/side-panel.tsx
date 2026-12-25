'use client';

import { useEffect, useRef, useState } from 'react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useMedia } from '@/hooks/use-media';

/**
 * Slides over the page and never moves it. It stays mounted while empty:
 * only then can it slide in, and only once, when another item is chosen.
 */
export function SidePanel({
  panelKey,
  onClose,
  children,
}: {
  /** Names the content; null closes the panel. */
  panelKey: string | null;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // With room beside it, the list stays usable under the open panel.
  const wide = useMedia('(min-width: 1024px)');
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef(false);
  const [shown, setShown] = useState(children);
  // The last content stays visible while the panel slides out.
  if (panelKey !== null && shown !== children) setShown(children);

  /** A press beside the panel closes it, with two exceptions. */
  const staysOpen = (event: Event) => {
    // Half-typed forms would be lost.
    if (typed.current && panel.current?.querySelector('form')) return true;
    // Cards, links and buttons do their own job; another card swaps the item.
    return (
      event.target instanceof Element &&
      event.target.closest(
        'a, button, input, label, select, textarea, [data-sonner-toaster]',
      ) !== null
    );
  };

  useEffect(() => {
    typed.current = false;
  }, [panelKey]);

  return (
    <Sheet
      open={panelKey !== null}
      onOpenChange={(open, details) => {
        if (open) return;
        if (details.reason === 'outside-press' && staysOpen(details.event)) {
          details.cancel();
          return;
        }
        onClose();
      }}
      modal={!wide}
    >
      <SheetContent
        ref={panel}
        // The panel itself, so a phone does not open its keyboard.
        initialFocus={panel}
        onInput={() => {
          typed.current = true;
        }}
        overlay={!wide}
        className="gap-0 overflow-y-auto overscroll-contain bg-card pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-base shadow-2xl outline-none data-[side=right]:w-full data-[side=right]:sm:max-w-[500px]"
      >
        {shown}
      </SheetContent>
    </Sheet>
  );
}

export function PanelHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="px-5 pt-4.5 pr-14 pb-4">
      <SheetTitle className="text-xl leading-snug title-type text-balance">
        {title}
      </SheetTitle>
      <SheetDescription className="mt-0.5 text-sm text-muted-foreground">
        {description}
      </SheetDescription>
    </header>
  );
}
