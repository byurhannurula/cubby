'use client';

import {
  ExternalLinkIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useSettings } from '@/components/app/app-data';
import { ConfirmButton } from '@/components/app/confirm-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { asChecked, buyLink, type FullItem, isLow } from '@/core/types';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { changeItemQuantity, deleteItems } from '@/server/actions';

import { EditForm } from './edit-form';
import { AddPartsDialog, Tray } from './item-kit';
import { Notes } from './item-notes';
import { Photos } from './item-photos';
import { Purchases } from './item-purchases';
import { usePanel } from './panel-state';
import { Plate } from './plate';
import { PanelHeader } from './side-panel';
import { Stepper } from './stepper';
import { Unchecked } from './unchecked';

export function ItemDetail({
  item,
  places,
  today,
  initialPart,
}: {
  item: FullItem;
  places: string[];
  today: string;
  initialPart: number | null;
}) {
  const [editing, setEditing] = useState(false);
  const { showPlaces } = useSettings();
  if (editing)
    return (
      <EditForm item={item} places={places} onDone={() => setEditing(false)} />
    );
  const where = [item.placeName, item.slot].filter(Boolean).join(' ');
  return (
    <>
      <PanelHeader
        title={item.name}
        description={[item.categoryLabel, showPlaces && where]
          .filter(Boolean)
          .join(', ')}
      />
      <div className="flex flex-1 flex-col gap-6 px-5">
        {!item.isKit && (
          <Plate item={item} full className="aspect-[16/10] rounded-xl" />
        )}
        {item.isKit ? (
          <Tray item={item} initialPart={initialPart} />
        ) : (
          <Stock item={item} />
        )}
        <Notes item={item} />
        <Facts item={item} today={today} />
        <div className="divide-y border-y">
          <Purchases item={item} today={today} />
          <Photos item={item} />
        </div>
      </div>
      <Actions item={item} onEdit={() => setEditing(true)} />
    </>
  );
}

function Stock({ item }: { item: FullItem }) {
  const url = buyLink(item);
  const [adding, setAdding] = useState(false);
  return (
    <section aria-label="Stock">
      <div className="flex items-center justify-between gap-3">
        <Stepper
          size="large"
          value={item.quantity}
          label={item.name}
          low={isLow(item)}
          onChange={(c) => changeItemQuantity(item.id, c)}
        />
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ExternalLinkIcon aria-hidden /> Buy again
          </a>
        )}
      </div>
      <Unchecked item={item} />
      <Button
        variant="ghost"
        className="mt-1.5 -ml-3.5 text-muted-foreground"
        onClick={() => setAdding(true)}
      >
        <PlusIcon aria-hidden /> Add values to make it a kit
      </Button>
      <AddPartsDialog item={item} open={adding} onOpenChange={setAdding} />
    </section>
  );
}

function Facts({ item, today }: { item: FullItem; today: string }) {
  const title = item.purchases.find(
    (p) => p.title && p.title !== item.name,
  )?.title;
  const facts = [
    ...asChecked(item.details).map((d) => [d.name, d.value]),
    ['Serial number', item.serial],
    [
      item.warrantyUntil && item.warrantyUntil < today
        ? 'Warranty ended'
        : 'Warranty until',
      item.warrantyUntil && formatDay(item.warrantyUntil),
    ],
    ['Warns at', item.lowAt === null ? '' : `${item.lowAt} left`],
    ['Shop title', title],
  ].filter(([, v]) => v);
  if (!facts.length) return null;
  return (
    <dl className="grid grid-cols-[7.5rem_1fr] gap-x-4 gap-y-2 text-sm">
      {facts.map(([k, v], i) => (
        // Two details may share a name.
        // oxlint-disable-next-line react/no-array-index-key
        <div key={`${k}-${i}`} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="break-words whitespace-pre-wrap">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Actions({ item, onEdit }: { item: FullItem; onEdit: () => void }) {
  const { close } = usePanel();
  return (
    <div className="sticky bottom-0 mt-6 flex gap-2 border-t bg-card px-5 py-3">
      <Button variant="outline" className="flex-1" onClick={onEdit}>
        <PencilIcon aria-hidden /> Edit item
      </Button>
      <ConfirmButton
        trigger={
          <Button variant="destructive">
            <Trash2Icon aria-hidden /> Delete
          </Button>
        }
        title={`Delete ${item.name}?`}
        description="Its values, photos and purchases are deleted too. This cannot be undone."
        action="Delete item"
        onConfirm={async () => {
          close();
          await deleteItems([item.id]);
          toast.success(`${item.name} deleted`);
        }}
      />
    </div>
  );
}
