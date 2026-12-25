'use client';

import { useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { type FullItem, isUnchecked } from '@/core/types';
import { attempt } from '@/lib/attempt';
import { confirmCount } from '@/server/actions';

/** Imported orders say how many were bought; one tap confirms the count. */
export function Unchecked({ item }: { item: FullItem }) {
  const [busy, startWork] = useTransition();
  if (!isUnchecked(item)) return null;
  return (
    <p className="mt-2.5 flex items-center justify-between gap-3 rounded-lg bg-low-soft py-1.5 pr-1.5 pl-3 text-sm text-low">
      This is how many you bought, not how many are left.
      <Button
        variant="ghost"
        size="sm"
        className="shrink-0 hover:bg-foreground/5 hover:text-low"
        disabled={busy}
        onClick={() =>
          startWork(async () => {
            await attempt(() => confirmCount(item.id));
          })
        }
      >
        Count is right
      </Button>
    </p>
  );
}
