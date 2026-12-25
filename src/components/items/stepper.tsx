'use client';

import { MinusIcon, PlusIcon } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';

import { MAX_QUANTITY } from '@/core/limits';
import { attempt } from '@/lib/attempt';
import { cn } from '@/lib/utils';
import type { QuantityChange } from '@/server/actions';

const clamp = (n: number) => Math.max(0, Math.min(MAX_QUANTITY, n));

export function Stepper({
  value,
  label,
  low,
  size = 'small',
  onChange,
}: {
  value: number;
  label: string;
  low?: boolean;
  size?: 'small' | 'large';
  onChange: (change: QuantityChange) => Promise<void>;
}) {
  const [shown, apply] = useOptimistic(value, (now, c: QuantityChange) =>
    clamp('to' in c ? c.to : now + c.by),
  );
  const [, startTransition] = useTransition();
  const send = (change: QuantityChange) =>
    startTransition(async () => {
      apply(change);
      await attempt(() => onChange(change));
    });
  const large = size === 'large';
  const button = cn(
    'flex shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-35',
    large ? 'size-10' : 'size-8',
  );
  return (
    <fieldset
      aria-label={`Quantity of ${label}`}
      className="flex w-fit min-w-0 items-center rounded-lg border bg-card p-px"
    >
      <button
        type="button"
        className={button}
        disabled={shown === 0}
        onClick={() => send({ by: -1 })}
      >
        <MinusIcon className="size-4" aria-hidden />
        <span className="sr-only">Take one</span>
      </button>
      <input
        key={shown}
        type="text"
        inputMode="numeric"
        aria-label="Quantity"
        defaultValue={shown}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={(e) => {
          const typed = e.target.value.trim();
          const to = clamp(Number(typed));
          // An empty field is a change of mind, not zero pieces.
          if (/^\d+$/.test(typed) && to !== shown) send({ to });
          else e.target.value = String(shown);
        }}
        className={cn(
          'rounded-md bg-transparent text-center title-type outline-none focus-visible:bg-secondary',
          large ? 'h-10 w-16 text-xl' : 'h-8 w-11 text-base sm:text-sm',
          low && 'text-low',
        )}
      />
      <button type="button" className={button} onClick={() => send({ by: 1 })}>
        <PlusIcon className="size-4" aria-hidden />
        <span className="sr-only">Add one</span>
      </button>
    </fieldset>
  );
}
