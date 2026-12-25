import { hasValueArt } from '@/core/categories';
import { entryCount, type FullItem, piecesIn, plural } from '@/core/types';
import { cn } from '@/lib/utils';

import { SlotTag } from './item-card';
import { PartTile } from './part-tile';
import { Plate } from './plate';

/** A kit laid open: every value in reach without opening the item first. */
export function KitBoard({
  item,
  onOpen,
  active,
}: {
  item: FullItem;
  onOpen: (id: number, part?: number) => void;
  active: boolean;
}) {
  const drawn = hasValueArt(item);
  return (
    <section
      className={cn(
        'rounded-xl border bg-card p-3 sm:p-4',
        active && 'border-brand ring-1 ring-brand',
      )}
    >
      <header className="mb-3 flex items-center gap-3">
        {item.images[0] && (
          // oxlint-disable-next-line nextjs/no-img-element
          <img
            src={`/images/${item.images[0]}?small`}
            alt=""
            className="h-11 w-14 shrink-0 rounded-md bg-white object-contain"
          />
        )}
        {!item.images[0] && (
          <Plate item={item} small className="h-11 w-14 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base title-type">
            <button
              type="button"
              onClick={() => onOpen(item.id)}
              className="hover:underline"
            >
              {item.name}
            </button>
          </h3>
          <p className="text-sm text-muted-foreground">
            {entryCount(item.kind, item.parts.length)},{' '}
            {plural(piecesIn(item), 'piece')}
          </p>
        </div>
        <SlotTag slot={item.slot} />
      </header>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1.5">
        {item.parts.map((p) => (
          <li key={p.id} className="flex">
            <PartTile
              item={item}
              part={p}
              drawn={drawn}
              onClick={() => onOpen(item.id, p.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
