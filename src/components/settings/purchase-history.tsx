'use client';

import { XIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

import { useItems } from '@/components/app/app-data';
import { FilterLink } from '@/components/app/filter-link';
import { ItemRow } from '@/components/items/item-card';
import { buttonVariants } from '@/components/ui/button';
import { formatMoney, formatPrice, inEur, sumEur } from '@/core/money';
import { plural } from '@/core/types';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';

const NO_DATE = 'unknown';

/** What was bought and when, for all years or the one in ?year=. */
export function PurchaseHistory() {
  const items = useItems();
  const year = useSearchParams().get('year');
  const all = items
    .flatMap((item) => item.purchases.map((purchase) => ({ item, purchase })))
    .toSorted((a, b) => b.purchase.boughtOn.localeCompare(a.purchase.boughtOn));
  const years = [
    ...Map.groupBy(all, (r) => r.purchase.boughtOn.slice(0, 4) || NO_DATE),
  ].map(([id, rows]) => ({
    id,
    label: id === NO_DATE ? 'Date unknown' : id,
    rows,
    eurCents: sumEur(rows.map((r) => r.purchase)),
  }));
  const selected = years.find((y) => y.id === year);
  const shown = selected ? [selected] : years;
  const total = sumEur(shown.flatMap((y) => y.rows.map((r) => r.purchase)));
  const most = Math.max(1, ...years.map((y) => y.eurCents));
  const count = shown.reduce((n, y) => n + y.rows.length, 0);
  return (
    <>
      {all.length === 0 ? (
        <p className="max-w-prose text-muted-foreground">
          Prices show here after you add a purchase to an item, or import old
          orders in Settings.
        </p>
      ) : (
        <div className="grid items-start gap-8 xl:grid-cols-[280px_1fr]">
          <section
            aria-label="Totals"
            className="rounded-xl border bg-card p-5 xl:sticky xl:top-6"
          >
            <p className="text-sm text-muted-foreground">
              {selected ? `Spent in ${selected.label}` : 'Spent in total'}
            </p>
            <p className="mt-1 text-3xl leading-tight title-type">
              {formatMoney(total, 'EUR')}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {plural(count, 'purchase')}
            </p>
            <nav aria-label="Years" className="-mx-2 mt-4 flex flex-col">
              {years.map((y) => {
                const active = y === selected;
                return (
                  <FilterLink
                    key={y.id}
                    // A second click on the open year shows all again.
                    href={active ? '/purchases' : `/purchases?year=${y.id}`}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'rounded-lg px-2 py-1.5 text-sm hover:bg-secondary',
                      active && 'bg-secondary',
                      selected && !active && 'text-muted-foreground',
                    )}
                  >
                    <span className="flex justify-between gap-3">
                      <span className="font-semibold">{y.label}</span>
                      <span>{formatMoney(y.eurCents, 'EUR')}</span>
                    </span>
                    <span className="mt-1 block h-1.5 rounded-full bg-muted-foreground/15">
                      <span
                        className={cn(
                          'block h-full rounded-full bg-brand',
                          selected && !active && 'opacity-35',
                        )}
                        style={{ width: `${(y.eurCents / most) * 100}%` }}
                      />
                    </span>
                  </FilterLink>
                );
              })}
            </nav>
            <p className="mt-4 text-sm leading-snug text-muted-foreground">
              Dollar prices use the average rate of the month of purchase, from
              the European Central Bank.
            </p>
          </section>
          <div className="flex min-w-0 flex-col gap-7">
            {shown.map((y) => (
              <section key={y.id}>
                <div className="mb-2 flex min-h-10 items-center justify-between gap-3">
                  <h2 className="text-base title-type">{y.label}</h2>
                  {selected && (
                    <FilterLink
                      href="/purchases"
                      className={cn(buttonVariants({ variant: 'outline' }))}
                    >
                      <XIcon aria-hidden /> Show all years
                    </FilterLink>
                  )}
                </div>
                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                  {y.rows.map(({ item, purchase: p }) => (
                    <div key={p.id} className="flex items-center">
                      <div className="min-w-0 flex-1">
                        <ItemRow
                          item={item}
                          aside={`${formatDay(p.boughtOn)}, ${p.store || 'store unknown'}`}
                        />
                      </div>
                      <span className="w-24 shrink-0 pr-4 text-right leading-tight">
                        <span className="block text-sm title-type">
                          {formatPrice(inEur(p), 'EUR')}
                        </span>
                        {p.currency === 'USD' && p.priceCents !== null && (
                          <span className="text-xs text-muted-foreground">
                            {formatMoney(p.priceCents, 'USD')}
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
