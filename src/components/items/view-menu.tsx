'use client';

import { SlidersHorizontalIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export type Show = 'all' | 'low' | 'unchecked';
export type Sort = 'category' | 'newest' | 'name' | 'fewest' | 'price';

const SHOW_LABELS: Record<Show, string> = {
  all: 'Everything',
  low: 'Running low',
  unchecked: 'Not counted',
};

const SORT_LABELS: Record<Sort, string> = {
  category: 'By category',
  newest: 'Newest first',
  name: 'Name',
  fewest: 'Fewest left',
  price: 'Highest price',
};

/** What to show and in which order. */
export function ViewMenu({
  showing,
  onShow,
  sort,
  onSort,
  lowCount,
  uncheckedCount,
}: {
  showing: Show;
  onShow: (v: Show) => void;
  sort: Sort;
  onSort: (v: Sort) => void;
  lowCount: number;
  uncheckedCount: number;
}) {
  const counts: Partial<Record<Show, number>> = {
    low: lowCount,
    unchecked: uncheckedCount,
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" className="px-2.5 sm:px-3.5">
            <SlidersHorizontalIcon aria-hidden />
            <span className={cn(showing === 'all' && 'max-sm:sr-only')}>
              {showing === 'all' ? SORT_LABELS[sort] : SHOW_LABELS[showing]}
            </span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Show</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={showing} onValueChange={onShow}>
            {(Object.keys(SHOW_LABELS) as Show[]).map((v) => (
              <DropdownMenuRadioItem key={v} value={v} className="py-1.5">
                {SHOW_LABELS[v]}
                {counts[v] !== undefined && (
                  <span className="text-muted-foreground">{counts[v]}</span>
                )}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sort</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={sort} onValueChange={onSort}>
            {(Object.keys(SORT_LABELS) as Sort[]).map((v) => (
              <DropdownMenuRadioItem key={v} value={v} className="py-1.5">
                {SORT_LABELS[v]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
