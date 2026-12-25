import { useSettings } from '@/components/app/app-data';
import { hasValueArt } from '@/core/categories';
import type { CardSize } from '@/core/settings';
import type { FullItem } from '@/core/types';
import { cn } from '@/lib/utils';

import { ItemCard, ItemRow, ItemTable } from './item-card';
import { KitBoard } from './kit-board';

export type View = 'grid' | 'list';

const GRID: Record<CardSize, string> = {
  small: 'sm:grid-cols-[repeat(auto-fill,minmax(172px,1fr))]',
  medium: 'sm:grid-cols-[repeat(auto-fill,minmax(208px,1fr))]',
  large: 'sm:grid-cols-[repeat(auto-fill,minmax(264px,1fr))]',
};

/** A board of two or three values would leave a whole row empty. */
const isBoard = (i: FullItem) =>
  i.isKit && i.parts.length >= 8 && (hasValueArt(i) || i.kind === 'resistor');

/** The same items as cards, as a table, or as rows to tick. */
export function ItemList({
  items,
  view,
  activeId,
  picked,
  boards,
  onPick,
  onOpen,
}: {
  items: FullItem[];
  view: View;
  activeId: number | null;
  /** The ticked items; null when nothing is being selected. */
  picked: Set<number> | null;
  /** Whether big kits show all their values. */
  boards: boolean;
  onPick: (id: number) => void;
  onOpen: (id: number, part?: number) => void;
}) {
  const { cardSize } = useSettings();
  if (picked)
    return (
      <div className="divide-y overflow-hidden rounded-xl border bg-card">
        {items.map((i) => (
          <ItemRow
            key={i.id}
            item={i}
            picked={picked.has(i.id)}
            onPick={() => onPick(i.id)}
          />
        ))}
      </div>
    );
  if (view === 'list')
    return <ItemTable items={items} onOpen={onOpen} activeId={activeId} />;
  const kits = boards ? items.filter(isBoard) : [];
  const cards = items.filter((i) => !kits.includes(i));
  return (
    <div className="flex flex-col gap-3">
      {cards.length > 0 && (
        <div
          className={cn('grid grid-cols-2 gap-2.5 sm:gap-3', GRID[cardSize])}
        >
          {cards.map((i) => (
            <ItemCard
              key={i.id}
              item={i}
              active={i.id === activeId}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
      {kits.map((i) => (
        <KitBoard
          key={i.id}
          item={i}
          active={i.id === activeId}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
