'use client';

import {
  LayoutGridIcon,
  ListChecksIcon,
  ListIcon,
  PlusIcon,
  XIcon,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useCategories, useItems } from '@/components/app/app-data';
import { FilterLink } from '@/components/app/filter-link';
import { Button } from '@/components/ui/button';
import { groupsOf } from '@/core/categories';
import { searchItems } from '@/core/search';
import {
  type FullItem,
  isLow,
  isUnchecked,
  lastPaidEur,
  piecesIn,
  plural,
} from '@/core/types';
import { useParamHref } from '@/hooks/use-param-href';
import { cn } from '@/lib/utils';

import { ColorCode } from './color-code';
import { EmptyCabinet } from './empty-cabinet';
import { ItemList, type View } from './item-list';
import { usePanel } from './panel-state';
import { PartHits } from './part-hits';
import { SelectionBar } from './selection-bar';
import { type Show, type Sort, ViewMenu } from './view-menu';

const COMPARE: Record<
  Exclude<Sort, 'category'>,
  (a: FullItem, b: FullItem) => number
> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  name: (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }),
  fewest: (a, b) => piecesIn(a) - piecesIn(b),
  price: (a, b) => (lastPaidEur(b) ?? 0) - (lastPaidEur(a) ?? 0),
};

/** All items, filtered by the address: ?c= category, ?q= search, ?show=. */
export function Inventory({ initialView }: { initialView: View }) {
  const items = useItems();
  const categories = useCategories();
  const [view, setView] = useState(initialView);
  const [sort, setSort] = useState<Sort>('category');
  const [picked, setPicked] = useState<Set<number> | null>(null);
  const hrefWith = useParamHref();
  const { view: opened, openItem, openAdd } = usePanel();
  const activeId = opened?.kind === 'item' ? opened.id : null;

  const params = useSearchParams();
  const query = params.get('q') ?? '';
  const category = categories.find((c) => c.id === params.get('c')) ?? null;
  const show = params.get('show');
  const showing: Show = show === 'low' || show === 'unchecked' ? show : 'all';

  // A search covers the whole inventory, whatever category is open.
  const searching = query.trim() !== '';
  const base = items.filter(
    (i) =>
      (searching || !category || i.category === category.id) &&
      (showing === 'all' || (showing === 'low' ? isLow(i) : isUnchecked(i))),
  );
  const found = searchItems(base, query);
  const order = new Map(categories.map((c, i) => [c.id, i]));
  const list = found.items.toSorted(
    sort === 'category'
      ? (a, b) =>
          (order.get(a.category) ?? 0) - (order.get(b.category) ?? 0) ||
          COMPARE.name(a, b)
      : COMPARE[sort],
  );
  const lowCount = items.filter(isLow).length;
  const uncheckedCount = items.filter(isUnchecked).length;
  const used = categories.filter((c) => items.some((i) => i.category === c.id));
  const grouped = !category && !searching && sort === 'category';

  const changeView = (v: View) => {
    setView(v);
    document.cookie = `view=${v}; path=/; max-age=31536000; samesite=lax`;
  };
  const togglePick = (id: number) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };
  // Only what is on screen counts, so a hidden item is never deleted.
  const chosen = list.filter((i) => picked?.has(i.id));

  const listProps = {
    view,
    activeId,
    picked,
    onPick: togglePick,
    onOpen: openItem,
    // One open category has room to lay its big kits out.
    boards: category !== null && !searching,
  };

  return (
    <>
      <header className="-mx-4 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 sm:-mx-6 sm:px-6 lg:sticky lg:top-0 lg:z-30 lg:min-h-16 lg:border-b lg:bg-background lg:py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-xl title-type">
            {searching
              ? `“${query.trim()}”`
              : category
                ? category.label
                : 'All items'}
          </h1>
          {(searching || showing !== 'all') && (
            <FilterLink
              href={hrefWith({ q: null, show: null })}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"
            >
              <XIcon className="size-4" aria-hidden />
              <span className="sr-only">Clear search and filter</span>
            </FilterLink>
          )}
          <p className="shrink-0 text-sm text-muted-foreground">
            {searching && found.parts.length > 0
              ? `${found.parts.length} in kits, ${plural(list.length, 'item')}`
              : `${list.length}`}
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ViewMenu
            showing={showing}
            onShow={(v) =>
              history.replaceState(
                null,
                '',
                hrefWith({ show: v === 'all' ? null : v }),
              )
            }
            sort={sort}
            onSort={setSort}
            lowCount={lowCount}
            uncheckedCount={uncheckedCount}
          />
          {items.length > 0 && (
            <Button
              variant="outline"
              aria-pressed={picked !== null}
              className="px-2.5 sm:px-3.5"
              onClick={() => setPicked(picked ? null : new Set())}
            >
              <ListChecksIcon className="sm:hidden" aria-hidden />
              <span className="max-sm:sr-only">
                {picked ? 'Done' : 'Select'}
              </span>
            </Button>
          )}
          <div className="flex rounded-lg border border-input bg-card p-0.5">
            {(
              [
                ['grid', LayoutGridIcon, 'Cards'],
                ['list', ListIcon, 'List'],
              ] as const
            ).map(([id, Icon, name]) => (
              <button
                key={id}
                type="button"
                title={name}
                aria-pressed={view === id}
                onClick={() => changeView(id)}
                className={cn(
                  'flex size-8.5 items-center justify-center rounded-md text-muted-foreground',
                  view === id && 'bg-secondary text-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">{name}</span>
              </button>
            ))}
          </div>
          <Button className="hidden lg:inline-flex" onClick={() => openAdd()}>
            <PlusIcon aria-hidden /> Add item
          </Button>
        </div>
      </header>

      {picked && (
        <SelectionBar
          chosen={chosen}
          total={list.length}
          onAll={() => setPicked(new Set(list.map((i) => i.id)))}
          onNone={() => setPicked(new Set())}
        />
      )}

      {searching && !picked && <ColorCode query={query} />}

      {found.parts.length > 0 && !picked && (
        <PartHits hits={found.parts} onOpen={openItem} />
      )}

      {grouped ? (
        <div className="flex flex-col gap-8">
          {groupsOf(used).map((group) => {
            const ids = new Set(
              used.filter((c) => c.group === group).map((c) => c.id),
            );
            const part = list.filter((i) => ids.has(i.category));
            if (!part.length) return null;
            return (
              <section key={group} aria-labelledby={`group-${group}`}>
                <h2
                  id={`group-${group}`}
                  className="mb-2.5 text-base title-type"
                >
                  {group}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    {part.length}
                  </span>
                </h2>
                <ItemList items={part} {...listProps} />
              </section>
            );
          })}
        </div>
      ) : (
        list.length > 0 && <ItemList items={list} {...listProps} />
      )}

      {items.length === 0 ? (
        <EmptyCabinet onAdd={() => openAdd()} />
      ) : (
        list.length + found.parts.length === 0 && (
          <div className="rounded-xl border border-dashed border-input px-6 py-14 text-center">
            <p className="text-lg title-type">Nothing matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {searching
                ? 'You do not have it, or it is saved under another name.'
                : 'No item here needs your attention.'}
            </p>
          </div>
        )
      )}
    </>
  );
}
