import type { PartHit } from '@/core/search';
import { isPartLow } from '@/core/types';
import { cn } from '@/lib/utils';

import { ValueArt } from './part-tile';

/** Values found inside kits, such as the 4.7 kΩ of a resistor kit. */
export function PartHits({
  hits,
  onOpen,
}: {
  hits: PartHit[];
  onOpen: (id: number, part: number) => void;
}) {
  return (
    <ul className="mb-6 grid gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
      {hits.map(({ item, part }) => (
        <li key={part.id}>
          <button
            type="button"
            onClick={() => onOpen(item.id, part.id)}
            className="flex w-full items-center gap-3 rounded-xl border bg-card p-2 text-left hover:border-input hover:shadow-sm"
          >
            <span className="flex h-14 w-22 shrink-0 items-center justify-center rounded-lg bg-plate">
              <ValueArt of={item} label={part.label} className="h-10 w-18" />
            </span>
            <span className="min-w-0 flex-1 pr-2">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-base title-type">{part.label}</span>
                <span
                  className={cn(
                    'text-sm',
                    isPartLow(item, part) && 'font-semibold text-low',
                  )}
                >
                  {part.quantity} left
                </span>
              </span>
              <span className="block truncate text-sm text-muted-foreground">
                {item.name}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
