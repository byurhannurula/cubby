'use client';

import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { BandsField } from '@/components/app/bands-field';
import { ConfirmButton } from '@/components/app/confirm-button';
import { FormError } from '@/components/app/field';
import { FormDialog } from '@/components/app/form-dialog';
import { Button } from '@/components/ui/button';
import { hasValueArt, isSmd, partKind } from '@/core/categories';
import {
  entryCount,
  type FullItem,
  isPartLow,
  type Part,
  piecesIn,
  plural,
} from '@/core/types';
import {
  capacitanceOf,
  capacitorCode,
  parseResistance,
  resistorBands,
  SMD,
} from '@/core/values';
import { useSubmit } from '@/hooks/use-submit';
import { attempt } from '@/lib/attempt';
import {
  addParts,
  changePartQuantity,
  deletePart,
  setBands,
} from '@/server/actions';

import { ContentsFields } from './form-parts';
import { PartTile, ValueArt } from './part-tile';
import { Stepper } from './stepper';
import { Unchecked } from './unchecked';

/** What to look for on the part itself. */
function markings(item: FullItem, part: Part): string {
  const kind = partKind(item.kind, part.label);
  if (kind === 'resistor') {
    if (item.bands === SMD) return 'SMD chip, no colour bands';
    const ohms = parseResistance(part.label);
    const bands = ohms === null ? null : resistorBands(ohms, item.bands);
    return bands
      ? bands.map((b) => b.name).join(', ')
      : `${item.bands} bands cannot show this value`;
  }
  if (kind === 'capacitor') {
    if (isSmd(item)) return 'SMD chip, no marking';
    const pf = capacitanceOf(part.label);
    return pf !== null && pf < 200_000 ? `Marked ${capacitorCode(pf)}` : '';
  }
  return '';
}

/** The contents of a kit: one value large, and all of them to choose from. */
export function Tray({
  item,
  initialPart,
}: {
  item: FullItem;
  initialPart: number | null;
}) {
  const [selectedId, setSelectedId] = useState(
    initialPart ?? item.parts[0]?.id ?? null,
  );
  const [adding, setAdding] = useState(false);
  const selected =
    item.parts.find((p) => p.id === selectedId) ?? item.parts[0] ?? null;
  const drawn = hasValueArt(item);
  const photo = item.images[0];
  return (
    <section aria-label="Contents">
      {selected && (
        <div className="rounded-xl border p-3">
          <div className="flex items-center gap-4">
            <span className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-plate">
              {drawn || !photo ? (
                <ValueArt
                  of={item}
                  label={selected.label}
                  className="h-16 w-28"
                />
              ) : (
                // oxlint-disable-next-line nextjs/no-img-element
                <img
                  src={`/images/${photo}?small`}
                  alt=""
                  className="size-full object-contain p-1 mix-blend-multiply"
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-2xl leading-tight title-type">
                {selected.label}
              </p>
              <p className="mt-0.5 text-sm leading-snug text-muted-foreground first-letter:uppercase">
                {markings(item, selected)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <Stepper
              key={selected.id}
              size="large"
              value={selected.quantity}
              label={selected.label}
              low={isPartLow(item, selected)}
              onChange={(c) => changePartQuantity(selected.id, c)}
            />
            <ConfirmButton
              trigger={
                <Button variant="ghost" size="icon">
                  <Trash2Icon aria-hidden />
                  <span className="sr-only">Remove {selected.label}</span>
                </Button>
              }
              title={`Remove ${selected.label}?`}
              description="It leaves this kit together with its count. To keep it in the list, set the count to 0."
              action="Remove"
              onConfirm={() => deletePart(selected.id)}
            />
          </div>
        </div>
      )}
      {item.kind === 'resistor' && (
        <div className="mt-2.5">
          <BandsField
            value={item.bands}
            onChange={(b) => void attempt(() => setBands(item.id, b))}
          />
        </div>
      )}
      <ul className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1.5">
        {item.parts.map((p) => (
          <li key={p.id} className="flex">
            <PartTile
              item={item}
              part={p}
              drawn={drawn}
              compact
              selected={p.id === selected?.id}
              onClick={() => setSelectedId(p.id)}
            />
          </li>
        ))}
        <li className="flex">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-input text-xs text-muted-foreground hover:border-foreground hover:text-foreground"
          >
            <PlusIcon className="size-4" aria-hidden />
            {item.kind === 'kit' ? 'Add parts' : 'Add values'}
          </button>
        </li>
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">
        {plural(piecesIn(item), 'piece')} in{' '}
        {entryCount(item.kind, item.parts.length)}
      </p>
      <Unchecked item={item} />
      <AddPartsDialog item={item} open={adding} onOpenChange={setAdding} />
    </section>
  );
}

export function AddPartsDialog({
  item,
  open,
  onOpenChange,
}: {
  item: FullItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <FormDialog
      title={item.kind === 'kit' ? 'Add parts' : 'Add values'}
      open={open}
      onOpenChange={onOpenChange}
    >
      <AddPartsForm item={item} onDone={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function AddPartsForm({
  item,
  onDone,
}: {
  item: FullItem;
  onDone: () => void;
}) {
  const [text, setText] = useState('');
  const [each, setEach] = useState('20');
  const { error, saving, onSubmit } = useSubmit(
    () => addParts(item.id, text, Number(each)),
    onDone,
  );
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <ContentsFields
        category={item.kind}
        bands={item.bands}
        text={text}
        each={each}
        onText={setText}
        onEach={setEach}
      />
      <FormError>{error}</FormError>
      <Button type="submit" disabled={saving}>
        Save
      </Button>
    </form>
  );
}
