'use client';

import { CalendarIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatDay, fromIsoDay, toIsoDay } from '@/lib/dates';
import { cn } from '@/lib/utils';

// Large, and hidden until the first date is changed.
const Calendar = dynamic(() =>
  import('@/components/ui/calendar').then((m) => m.Calendar),
);

/** Sends YYYY-MM-DD under `name`, or an empty text when cleared. */
export function DatePicker({
  name,
  defaultValue = '',
  empty,
  yearsAhead = 0,
}: {
  name: string;
  defaultValue?: string;
  empty: string;
  yearsAhead?: number;
}) {
  const [thisYear] = useState(() => new Date().getFullYear());
  const [open, setOpen] = useState(false);
  const [iso, setIso] = useState(defaultValue);
  const choose = (value: string) => {
    setIso(value);
    setOpen(false);
  };
  const selected = iso ? fromIsoDay(iso) : undefined;
  return (
    <>
      <input type="hidden" name={name} value={iso} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className={cn(
                'w-full justify-between px-3 text-base font-normal md:text-sm',
                !iso && 'text-muted-foreground',
              )}
            >
              {iso ? formatDay(iso) : empty}
              <CalendarIcon className="text-muted-foreground" aria-hidden />
            </Button>
          }
        />
        <PopoverContent align="start" className="w-auto gap-0 p-1.5">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            weekStartsOn={1}
            className="[--cell-size:--spacing(9)]"
            startMonth={new Date(2010, 0)}
            endMonth={new Date(thisYear + yearsAhead, 11)}
            defaultMonth={selected}
            selected={selected}
            onSelect={(d) => d && choose(toIsoDay(d))}
          />
          <div className="flex justify-between border-t pt-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!iso}
              onClick={() => choose('')}
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => choose(toIsoDay(new Date()))}
            >
              Today
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
