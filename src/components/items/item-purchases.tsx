'use client';

import { ExternalLinkIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { ConfirmButton } from '@/components/app/confirm-button';
import { FormError } from '@/components/app/field';
import { Fold } from '@/components/app/fold';
import { FormDialog } from '@/components/app/form-dialog';
import { Button } from '@/components/ui/button';
import { formatEach, formatMoney, formatPrice, inEur } from '@/core/money';
import { type FullItem, lastPaidEur, type Purchase } from '@/core/types';
import { useSubmit } from '@/hooks/use-submit';
import { formatDay } from '@/lib/dates';
import { deletePurchase, savePurchase } from '@/server/actions';

import { PurchaseFields } from './form-parts';

export function Purchases({ item, today }: { item: FullItem; today: string }) {
  const [editing, setEditing] = useState<Purchase | 'new' | null>(null);
  const current = editing === 'new' ? undefined : (editing ?? undefined);
  const paid = lastPaidEur(item);
  return (
    <Fold
      title="Purchases"
      summary={
        paid === null
          ? String(item.purchases.length)
          : `${item.purchases.length}, last ${formatMoney(paid, 'EUR')}`
      }
    >
      {item.purchases.length === 0 ? (
        <p className="text-muted-foreground">
          No price saved. Add a purchase to keep what you paid.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {item.purchases.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-lg leading-none title-type">
                    {formatPrice(inEur(p), 'EUR')}
                  </span>
                  {p.quantity > 1 && p.priceCents !== null && (
                    <span className="text-sm text-muted-foreground">
                      {p.quantity} ×{' '}
                      {formatEach(inEur(p) ?? 0, p.quantity, 'EUR')}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[
                    formatDay(p.boughtOn),
                    p.currency === 'USD' &&
                      p.priceCents !== null &&
                      `paid ${formatMoney(p.priceCents, 'USD')}`,
                    p.store,
                    p.orderNo && `No. ${p.orderNo}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex size-10 items-center justify-center rounded-lg hover:bg-muted"
                >
                  <ExternalLinkIcon className="size-4" aria-hidden />
                  <span className="sr-only">Open the listing</span>
                </a>
              )}
              <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
                <PencilIcon aria-hidden />
                <span className="sr-only">
                  Edit purchase from {formatDay(p.boughtOn)}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="outline"
        className="mt-3"
        onClick={() => setEditing('new')}
      >
        <PlusIcon aria-hidden /> Add purchase
      </Button>
      <FormDialog
        title={current ? 'Edit purchase' : 'Add purchase'}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <PurchaseForm
          item={item}
          purchase={current}
          today={today}
          onDone={() => setEditing(null)}
        />
      </FormDialog>
    </Fold>
  );
}

function PurchaseForm({
  item,
  purchase,
  today,
  onDone,
}: {
  item: FullItem;
  purchase?: Purchase;
  today: string;
  onDone: () => void;
}) {
  const { error, saving, onSubmit } = useSubmit(
    (form) => savePurchase(item.id, purchase?.id ?? null, form),
    onDone,
  );
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <PurchaseFields
        today={today}
        purchase={purchase}
        title={purchase ? undefined : item.purchases[0]?.title}
      />
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        {purchase && (
          <ConfirmButton
            trigger={
              <Button type="button" variant="destructive">
                Delete
              </Button>
            }
            title="Delete this purchase?"
            description="Its price, date and link are removed from the item."
            action="Delete purchase"
            onConfirm={async () => {
              await deletePurchase(purchase.id);
              onDone();
            }}
          />
        )}
        <Button type="submit" className="flex-1" disabled={saving}>
          Save purchase
        </Button>
      </div>
    </form>
  );
}
