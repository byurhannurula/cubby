'use client';

import {
  LayoutGridIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  ShapesIcon,
} from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { usePanel } from '@/components/items/panel-state';
import { groupsOf } from '@/core/categories';
import { cn } from '@/lib/utils';

import { useCategories, useSettings } from './app-data';
import { SearchButton, useCommandCenter } from '../command/command-center';
import { FilterLink } from './filter-link';
import { LogoMark } from './logo';
import { PartArt } from './part-art';

type Counts = Record<string, number>;

const ITEMS = { href: '/', label: 'Items', icon: LayoutGridIcon };
const PLACES = { href: '/places', label: 'Places', icon: MapPinIcon };
const SETTINGS = { href: '/settings', label: 'Settings', icon: SettingsIcon };

/** Purchases are a page of Settings. */
const isOpen = (href: string, pathname: string) =>
  pathname === href || (href === '/settings' && pathname === '/purchases');

function useShownGroups(counts: Counts) {
  const categories = useCategories();
  return groupsOf(categories)
    .map((group) => ({
      group,
      list: categories.filter((c) => c.group === group && counts[c.id]),
    }))
    .filter((g) => g.list.length > 0);
}

const row =
  'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm hover:bg-secondary';
const activeRow = 'bg-secondary font-semibold';

export function Sidebar({ counts }: { counts: Counts }) {
  const { showPlaces } = useSettings();
  const groups = useShownGroups(counts);
  const pathname = usePathname();
  const category = useSearchParams().get('c');
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const page = ({ href, label, icon: Icon }: typeof ITEMS, count?: number) => {
    const active = isOpen(href, pathname) && !category;
    return (
      <FilterLink
        key={href}
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(row, active && activeRow)}
      >
        <Icon className="size-4.5" aria-hidden />
        <span className="flex-1">{label}</span>
        {count !== undefined && (
          <span className="text-xs font-normal text-muted-foreground">
            {count}
          </span>
        )}
      </FilterLink>
    );
  };
  return (
    <aside className="sticky top-0 hidden h-screen w-68 shrink-0 flex-col border-r bg-card lg:flex">
      <FilterLink
        href="/"
        className="flex h-16 shrink-0 items-center gap-2.5 px-5"
      >
        <LogoMark className="size-7" />
        <span className="text-lg title-type">Cubby</span>
      </FilterLink>
      <div className="px-3 pb-3">
        <SearchButton />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4">
        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {page(ITEMS, total)}
          {showPlaces && page(PLACES)}
        </nav>
        <nav aria-label="Categories" className="flex flex-col gap-5">
          {groups.map(({ group, list }) => (
            <section key={group}>
              <h2 className="mb-1 px-2.5 text-xs text-muted-foreground">
                {group}
              </h2>
              {list.map((c) => {
                const active = category === c.id;
                return (
                  <FilterLink
                    key={c.id}
                    href={`/?c=${c.id}`}
                    aria-current={active ? 'page' : undefined}
                    className={cn(row, active && activeRow)}
                  >
                    <PartArt category={c.kind} className="h-4.5 w-6 shrink-0" />
                    <span className="flex-1 truncate">{c.label}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {counts[c.id]}
                    </span>
                  </FilterLink>
                );
              })}
            </section>
          ))}
        </nav>
      </div>
      <div className="border-t p-3">{page(SETTINGS)}</div>
    </aside>
  );
}

const tabClass = (active: boolean) =>
  cn(
    'flex min-w-0 flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px]',
    active ? 'font-semibold text-foreground' : 'text-muted-foreground',
  );

function TabIcon({
  icon: Icon,
  active,
}: {
  icon: typeof PlusIcon;
  active: boolean;
}) {
  return (
    <Icon className="size-5.5" strokeWidth={active ? 2.3 : 1.8} aria-hidden />
  );
}

/** Phone bar: two on each side, and adding in the middle for the thumb. */
export function BottomNav({ counts }: { counts: Counts }) {
  const pathname = usePathname();
  const category = useSearchParams().get('c');
  const openSearch = useCommandCenter();
  const { openAdd } = usePanel();
  const [choosing, setChoosing] = useState(false);
  const link = ({ href, label, icon }: typeof ITEMS) => {
    const active = isOpen(href, pathname) && !category;
    return (
      <FilterLink
        href={href}
        aria-current={active ? 'page' : undefined}
        className={tabClass(active)}
      >
        <TabIcon icon={icon} active={active} />
        {label}
      </FilterLink>
    );
  };
  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {link(ITEMS)}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={choosing}
          onClick={() => setChoosing(true)}
          className={tabClass(category !== null)}
        >
          <TabIcon icon={ShapesIcon} active={category !== null} />
          Categories
        </button>
        <button
          type="button"
          onClick={() => openAdd()}
          aria-label="Add item"
          className="flex justify-center"
        >
          <span className="-mt-4 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md ring-4 ring-background active:scale-95">
            <PlusIcon className="size-6.5" aria-hidden />
          </span>
        </button>
        <button type="button" onClick={openSearch} className={tabClass(false)}>
          <TabIcon icon={SearchIcon} active={false} />
          Search
        </button>
        {link(SETTINGS)}
      </nav>
      <CategorySheet
        counts={counts}
        open={choosing}
        onOpenChange={setChoosing}
      />
    </>
  );
}

function CategorySheet({
  counts,
  open,
  onOpenChange,
}: {
  counts: Counts;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const groups = useShownGroups(counts);
  const category = useSearchParams().get('c');
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[82lvh] gap-0 rounded-t-2xl bg-card pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader className="px-4 pt-4 pb-3">
          <SheetTitle className="text-lg title-type">Categories</SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Categories"
          className="flex flex-col gap-5 overflow-y-auto px-4 pb-6"
        >
          {groups.map(({ group, list }) => (
            <section key={group}>
              <h3 className="mb-1.5 text-sm text-muted-foreground">{group}</h3>
              <div className="grid grid-cols-2 gap-2">
                {list.map((c) => (
                  <FilterLink
                    key={c.id}
                    href={`/?c=${c.id}`}
                    onClick={() => onOpenChange(false)}
                    aria-current={category === c.id ? 'page' : undefined}
                    className={cn(
                      'flex h-12 items-center gap-2.5 rounded-lg bg-secondary/70 px-3 text-sm font-medium',
                      category === c.id && 'ring-2 ring-foreground',
                    )}
                  >
                    <PartArt category={c.kind} className="h-5 w-7 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{c.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {counts[c.id]}
                    </span>
                  </FilterLink>
                ))}
              </div>
            </section>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
