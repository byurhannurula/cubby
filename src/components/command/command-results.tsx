'use client';

import { Command as CommandPrimitive } from 'cmdk';
import {
  LinkIcon,
  ListFilterIcon,
  type LucideIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';

import { useCategories, useItems } from '@/components/app/app-data';
import { BandList } from '@/components/app/band-list';
import { PartArt } from '@/components/app/part-art';
import { usePanel } from '@/components/items/panel-state';
import { ValueArt } from '@/components/items/part-tile';
import { Plate } from '@/components/items/plate';
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import type { Category } from '@/core/categories';
import { formatMoney } from '@/core/money';
import { searchItems } from '@/core/search';
import { type FullItem, lastPaidEur, piecesIn, plural } from '@/core/types';
import {
  type Bands,
  formatResistance,
  parseResistance,
  resistorBands,
} from '@/core/values';
import { useGo } from '@/hooks/use-go';

import { type Action, useCommands } from './use-commands';

const MAX_ITEMS = 8;
const MAX_PARTS = 5;

function findAll(items: FullItem[], query: string) {
  if (!query) return { items: [], parts: [] };
  const all = searchItems(items, query);
  const inName = (i: FullItem) =>
    i.name.toLowerCase().includes(query.toLowerCase());
  return {
    parts: all.parts,
    // Shop titles match many words; a hit in the name is the better one.
    items: all.items.toSorted((a, b) => Number(inName(b)) - Number(inName(a))),
  };
}

export function CommandResults({
  counts,
  input,
  close,
}: {
  counts: Record<string, number>;
  input: React.RefObject<HTMLInputElement | null>;
  close: () => void;
}) {
  const [typed, setTyped] = useState('');
  const list = useRef<HTMLDivElement>(null);
  // Not deferred: cmdk highlights the first row right after a key press, and
  // Enter would do nothing if the rows came later.
  const query = typed.trim();
  const categories = useCategories();
  const items = useItems();
  const openPage = useGo();
  const { openItem, openAdd } = usePanel();

  const add = (prefill?: { name?: string; link?: string }) => () => {
    close();
    openAdd(prefill);
  };
  const show = (id: number, part?: number) => () => {
    close();
    openItem(id, part);
  };
  const go = (href: string) => () => {
    close();
    openPage(href);
  };

  const { actions, pages, themes } = useCommands({ go, add, close });
  const needle = query.toLowerCase();
  const matches = (a: Action) =>
    `${a.label} ${a.words}`.toLowerCase().includes(needle);
  // "dark" means the theme, not a cable whose colour is Dark Gray.
  const starts = (label: string) =>
    needle.length > 1 && label.toLowerCase().startsWith(needle);
  const direct = [...actions, ...pages, ...themes].filter((a) =>
    starts(a.label),
  );
  const rest = (list: Action[]) =>
    list.filter((a) => matches(a) && !direct.includes(a));
  const shownCategories = categories.filter(
    (c) => counts[c.id] > 0 && c.label.toLowerCase().includes(needle),
  );

  const directCategories = shownCategories.filter((c) => starts(c.label));
  const otherCategories = shownCategories.filter((c) => !starts(c.label));
  const found = findAll(items, query);
  const isLink = /^https?:\/\/\S+$/i.test(query);
  const ohms = isLink ? null : parseResistance(query);
  const total = found.items.length + found.parts.length;

  return (
    <Command shouldFilter={false} loop className="rounded-none! p-0">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b pl-4">
        <SearchIcon
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <CommandPrimitive.Input
          ref={input}
          value={typed}
          onValueChange={(text) => {
            setTyped(text);
            // After cmdk has scrolled to its new selection.
            requestAnimationFrame(() => list.current?.scrollTo({ top: 0 }));
          }}
          placeholder="Search or choose an action"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={close}
          className="mr-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <span className="sm:hidden">Cancel</span>
          <kbd className="hidden font-sans text-xs sm:inline">Esc</kbd>
        </button>
      </div>
      <CommandList
        ref={list}
        className="max-h-none flex-1 scroll-py-2 p-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:max-h-[58vh]"
      >
        {isLink && (
          <CommandGroup heading="Link">
            <Row
              value="add-link"
              icon={LinkIcon}
              label="Add item from this link"
              onSelect={add({ link: query })}
            />
          </CommandGroup>
        )}

        <Categories
          heading="Category"
          list={directCategories}
          counts={counts}
          go={go}
        />
        <Actions heading="Action" actions={direct} />

        {ohms !== null && ohms > 0 && (
          <CommandGroup heading={`Colour code of ${formatResistance(ohms)}`}>
            {([5, 4] as Bands[]).map((bands) => {
              const colors = resistorBands(ohms, bands);
              if (!colors) return null;
              return (
                <CommandItem
                  key={bands}
                  value={`code-${bands}`}
                  onSelect={go(`/?q=${encodeURIComponent(query)}`)}
                  className="gap-3 py-2"
                >
                  <span className="flex h-9 w-16 shrink-0 items-center rounded-md bg-plate px-1">
                    <PartArt
                      category="resistor"
                      label={formatResistance(ohms)}
                      bands={bands}
                      className="size-full"
                    />
                  </span>
                  <BandList colors={colors} />
                  <CommandShortcut className="hidden tracking-normal sm:block">
                    {bands === 5 ? 'Blue, 1 %' : 'Beige, 5 %'}
                  </CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {found.parts.length > 0 && (
          <CommandGroup heading="In kits">
            {found.parts.slice(0, MAX_PARTS).map(({ item, part }) => (
              <CommandItem
                key={part.id}
                value={`part-${part.id}`}
                onSelect={show(item.id, part.id)}
                className="gap-3 py-2"
              >
                <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-md bg-plate p-1">
                  <ValueArt
                    of={item}
                    label={part.label}
                    className="size-full"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {part.label}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.name}
                  </span>
                </span>
                <CommandShortcut className="shrink-0 tracking-normal">
                  {part.quantity} left
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {found.items.length > 0 && !isLink && (
          <CommandGroup heading="Items">
            {found.items.slice(0, MAX_ITEMS).map((item) => {
              const paid = lastPaidEur(item);
              return (
                <CommandItem
                  key={item.id}
                  value={`item-${item.id}`}
                  onSelect={show(item.id)}
                  className="gap-3 py-2"
                >
                  <Plate item={item} small className="h-9 w-12 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {item.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.categoryLabel}, {plural(piecesIn(item), 'piece')}
                    </span>
                  </span>
                  <CommandShortcut className="shrink-0 tracking-normal">
                    {paid !== null && formatMoney(paid, 'EUR')}
                  </CommandShortcut>
                </CommandItem>
              );
            })}
            {total > 1 && (
              <Row
                value="all-results"
                icon={ListFilterIcon}
                label={`Show all ${plural(total, 'result')} on the page`}
                onSelect={go(`/?q=${encodeURIComponent(query)}`)}
              />
            )}
          </CommandGroup>
        )}

        <Actions heading="Actions" actions={rest(actions)} />
        <Actions heading="Go to" actions={rest(pages)} />
        <Categories
          heading="Categories"
          list={otherCategories}
          counts={counts}
          go={go}
        />
        <Actions heading="Theme" actions={rest(themes)} />

        {query && !isLink && (
          <CommandGroup
            heading={total === 0 ? 'You do not have this' : 'Not in the list?'}
          >
            <Row
              value="add-named"
              icon={PlusIcon}
              label={`Add “${query}” as a new item`}
              onSelect={add({ name: query })}
            />
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

function Categories({
  heading,
  list,
  counts,
  go,
}: {
  heading: string;
  list: Category[];
  counts: Record<string, number>;
  go: (href: string) => () => void;
}) {
  if (!list.length) return null;
  return (
    <CommandGroup heading={heading}>
      {list.map((c) => (
        <CommandItem
          key={c.id}
          value={`category-${c.id}`}
          onSelect={go(`/?c=${c.id}`)}
          className="gap-3 py-2"
        >
          <PartArt category={c.kind} className="h-5! w-7!" />
          {c.label}
          <CommandShortcut className="tracking-normal">
            {counts[c.id]}
          </CommandShortcut>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}

function Actions({ heading, actions }: { heading: string; actions: Action[] }) {
  if (!actions.length) return null;
  return (
    <CommandGroup heading={heading}>
      {actions.map((a) => (
        <Row
          key={a.label}
          value={a.label}
          icon={a.icon}
          label={a.label}
          hint={a.hint}
          onSelect={a.run}
        />
      ))}
    </CommandGroup>
  );
}

function Row({
  value,
  icon: Icon,
  label,
  hint,
  onSelect,
}: {
  value: string;
  icon: LucideIcon;
  label: string;
  hint?: string;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={value} onSelect={onSelect} className="gap-3 py-2">
      <Icon className="mx-1.5 text-muted-foreground" aria-hidden />
      <span className="truncate">{label}</span>
      <CommandShortcut className="tracking-normal">{hint}</CommandShortcut>
    </CommandItem>
  );
}
