'use client';

import { ExternalLinkIcon } from 'lucide-react';
import { memo } from 'react';

import { useSettings } from '@/components/app/app-data';
import { formatMoney } from '@/core/money';
import {
  buyLink,
  entryCount,
  type FullItem,
  isLow,
  lastPaid,
  lastPaidEur,
  piecesIn,
  plural,
} from '@/core/types';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { changeItemQuantity } from '@/server/actions';

import { usePanel } from './panel-state';
import { Plate } from './plate';
import { Stepper } from './stepper';

export function SlotTag({ slot }: { slot: string }) {
  const { showPlaces } = useSettings();
  if (!slot || !showPlaces) return null;
  return (
    <span className="shrink-0 rounded-[5px] border border-input bg-card px-1.5 text-xs leading-5 font-semibold text-foreground">
      {slot}
    </span>
  );
}

function LowTag() {
  return (
    <span className="rounded-[5px] bg-low-soft px-1.5 text-xs leading-5 font-semibold text-low">
      Low
    </span>
  );
}

function Count({ item }: { item: FullItem }) {
  if (item.isKit)
    return (
      <span className="flex h-8.5 items-center text-sm title-type whitespace-nowrap">
        {entryCount(item.kind, item.parts.length)}
      </span>
    );
  return (
    // Above the link that covers the whole card.
    <span className="relative z-10">
      <Stepper
        value={item.quantity}
        label={item.name}
        low={isLow(item)}
        onChange={(c) => changeItemQuantity(item.id, c)}
      />
    </span>
  );
}

function BuyAgain({ item, className }: { item: FullItem; className?: string }) {
  const url = buyLink(item);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title="Open in the shop"
      className={cn(
        'relative z-10 flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground',
        className,
      )}
    >
      <ExternalLinkIcon className="size-4" aria-hidden />
      <span className="sr-only">Open {item.name} in the shop</span>
    </a>
  );
}

const paidText = (item: FullItem) => {
  const cents = lastPaidEur(item);
  return cents === null ? '' : formatMoney(cents, 'EUR');
};

type OpenHandler = (id: number, part?: number) => void;

type CardProps = { item: FullItem; active: boolean; onOpen: OpenHandler };

/** Every action brings new objects for all items, mostly with equal data. */
const sameCard = (a: CardProps, b: CardProps) =>
  a.active === b.active &&
  a.onOpen === b.onOpen &&
  (a.item === b.item || JSON.stringify(a.item) === JSON.stringify(b.item));

/** Memoised: one click would redraw hundreds of cards. */
export const ItemCard = memo(function ItemCard({
  item,
  active,
  onOpen,
}: CardProps) {
  return (
    <article
      className={cn(
        // Cards far below are not laid out until they come near.
        'relative flex flex-col rounded-xl border bg-card transition-[border-color,box-shadow] [contain-intrinsic-size:auto_260px] [content-visibility:auto] duration-150 hover:border-input hover:shadow-sm',
        active && 'border-brand ring-1 ring-brand hover:border-brand',
      )}
    >
      <Plate item={item} className="m-1.5 mb-0 aspect-[5/4]" />
      {isLow(item) && (
        <span className="absolute top-3 left-3">
          <LowTag />
        </span>
      )}
      <div className="flex flex-1 flex-col px-3 pt-2.5 pb-2.5">
        <h3 className="min-h-[2.6em] text-[15px] leading-[1.3] font-semibold sm:text-sm">
          <button
            type="button"
            onClick={() => onOpen(item.id)}
            className="text-left after:absolute after:inset-0 after:cursor-pointer after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            <span className="line-clamp-2">{item.name}</span>
          </button>
        </h3>
        <div className="mt-2 flex items-center justify-between gap-1">
          <Count item={item} />
          <span className="flex items-center text-sm text-muted-foreground">
            <span className="hidden min-[420px]:inline">{paidText(item)}</span>
            <BuyAgain item={item} className="-mr-1.5" />
          </span>
        </div>
      </div>
    </article>
  );
}, sameCard);

/** The list view: one line per item, with more columns as space allows. */
export function ItemTable({
  items,
  onOpen,
  activeId,
}: {
  items: FullItem[];
  onOpen: OpenHandler;
  activeId: number | null;
}) {
  return (
    <div className="@container overflow-hidden rounded-xl border bg-card">
      <table className="w-full table-fixed text-sm">
        <thead className="hidden text-left text-xs text-muted-foreground @2xl:table-header-group">
          <tr className="border-b *:px-3 *:py-2.5 *:font-medium">
            <th>Item</th>
            <th className="w-36">In stock</th>
            <th className="w-24 text-right">Paid</th>
            <th className="hidden w-32 @4xl:table-cell">Bought</th>
            <th className="hidden w-56 @6xl:table-cell">Store</th>
            <th className="w-14">
              <span className="sr-only">Shop</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => {
            const paid = lastPaid(item) ?? item.purchases[0];
            return (
              <tr
                key={item.id}
                className={cn(
                  'relative hover:bg-secondary/60 *:px-3 *:py-2',
                  activeId === item.id && 'bg-secondary',
                )}
              >
                <td>
                  <span className="flex items-center gap-3">
                    <Plate item={item} small className="h-11 w-14 shrink-0" />
                    <span className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpen(item.id)}
                        className="block max-w-full truncate font-semibold after:absolute after:inset-0 after:cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <span className="block truncate text-muted-foreground">
                        {item.categoryLabel}
                      </span>
                    </span>
                    {isLow(item) && <LowTag />}
                    <SlotTag slot={item.slot} />
                  </span>
                </td>
                <td className="w-32 @2xl:w-36">
                  <Count item={item} />
                </td>
                <td className="hidden text-right @2xl:table-cell">
                  {paidText(item)}
                </td>
                <td className="hidden text-muted-foreground @4xl:table-cell">
                  {paid && formatDay(paid.boughtOn)}
                </td>
                <td className="hidden truncate text-muted-foreground @6xl:table-cell">
                  {paid?.store}
                </td>
                <td className="hidden @2xl:table-cell">
                  <BuyAgain item={item} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

type RowProps = {
  item: FullItem;
  aside?: React.ReactNode;
} & (
  | { picked?: never; onPick?: never }
  | { picked: boolean; onPick: () => void }
);

/** Opens the item, or is a checkbox row while selecting. */
export function ItemRow({ item, aside, picked, onPick }: RowProps) {
  const { openItem } = usePanel();
  const className = cn(
    'flex items-center gap-3 px-3 py-2 hover:bg-secondary/60',
    picked && 'bg-secondary',
  );
  const content = (
    <>
      <Plate item={item} small className="h-11 w-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {item.name}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {item.categoryLabel}
        </span>
      </span>
      {isLow(item) && <LowTag />}
      <SlotTag slot={item.slot} />
      <span className="hidden min-w-24 text-right text-sm whitespace-nowrap text-muted-foreground sm:block">
        {aside ?? plural(piecesIn(item), 'pc')}
      </span>
    </>
  );
  if (picked === undefined)
    return (
      <button
        type="button"
        onClick={() => openItem(item.id)}
        className={cn(className, 'w-full text-left')}
      >
        {content}
      </button>
    );
  return (
    <label className={cn(className, 'cursor-pointer')}>
      <input
        type="checkbox"
        checked={picked}
        onChange={onPick}
        className="size-4.5 shrink-0 accent-primary"
      />
      {content}
    </label>
  );
}
