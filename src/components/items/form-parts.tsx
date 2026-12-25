'use client';

import { XIcon, PlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';

import { useCategories, useSettings } from '@/components/app/app-data';
import { CategoryDialog } from '@/components/app/category-dialog';
import { DatePicker } from '@/components/app/date-picker';
import { Field } from '@/components/app/field';
import { Picker } from '@/components/app/picker';
import { SuggestInput } from '@/components/app/suggest-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { type CategoryId, DETAIL_IDEAS } from '@/core/categories';
import { CURRENCIES } from '@/core/money';
import { parsePartsText, PRESETS } from '@/core/parts';
import {
  type Detail,
  entryCount,
  type FullItem,
  plural,
  type Purchase,
} from '@/core/types';
import type { Bands } from '@/core/values';

import { ValueArt } from './part-tile';

export function CategoryField({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const categories = useCategories();
  return (
    <div className="flex items-end gap-2">
      <Field label="Category" className="min-w-0 flex-1">
        <Picker
          name="category"
          value={value}
          onChange={onChange}
          options={categories.map((c) => ({
            value: c.id,
            label: c.label,
            group: c.group,
          }))}
        />
      </Field>
      <CategoryDialog onSaved={onChange} />
    </div>
  );
}

/** Any fact about an item, with common names one tap away. */
export function DetailsFields({
  kind,
  details = [],
}: {
  kind: CategoryId;
  details?: Detail[];
}) {
  const [rows, setRows] = useState(() =>
    details.map((d, id) => ({ ...d, id })),
  );
  const nextId = useRef(details.length);
  const add = (name: string) =>
    setRows([...rows, { id: nextId.current++, name, value: '' }]);
  const ideas = (DETAIL_IDEAS[kind] ?? []).filter(
    (n) => !rows.some((r) => r.name === n),
  );
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 font-semibold">Details</legend>
      {rows.map((r) => (
        <div key={r.id} className="flex gap-2">
          <Input
            name="detailName"
            aria-label="Detail name"
            placeholder="Name"
            defaultValue={r.name}
            autoComplete="off"
            className="w-2/5"
          />
          <Input
            name="detailValue"
            aria-label={r.name || 'Detail value'}
            placeholder="Value"
            defaultValue={r.value}
            autoComplete="off"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the row appears because the person asked for it
            autoFocus={!r.value && r.name !== ''}
            className="flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
          >
            <XIcon aria-hidden />
            <span className="sr-only">Remove {r.name || 'detail'}</span>
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {ideas.map((n) => (
          <Button
            key={n}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => add(n)}
          >
            <PlusIcon aria-hidden /> {n}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => add('')}
        >
          <PlusIcon aria-hidden /> Other detail
        </Button>
      </div>
    </fieldset>
  );
}

export function PlaceFields({
  places,
  item,
}: {
  places: string[];
  item?: FullItem;
}) {
  const { showPlaces } = useSettings();
  if (!showPlaces) return null;
  return (
    <div className="grid grid-cols-[1fr_6rem] gap-3">
      <Field label="Place">
        <SuggestInput
          name="place"
          items={places}
          defaultValue={item?.placeName}
          placeholder="Drawer cabinet"
        />
      </Field>
      <Field label="Slot">
        <Input
          name="slot"
          defaultValue={item?.slot}
          placeholder="A3"
          autoComplete="off"
        />
      </Field>
    </div>
  );
}

export function MoreFields({ item }: { item?: FullItem }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Serial number">
          <Input name="serial" defaultValue={item?.serial} autoComplete="off" />
        </Field>
        <Field label="Warranty until">
          <DatePicker
            name="warrantyUntil"
            defaultValue={item?.warrantyUntil}
            empty="No warranty"
            yearsAhead={10}
          />
        </Field>
      </div>
      <Field label="Notes">
        <Textarea name="notes" defaultValue={item?.notes} rows={3} />
      </Field>
    </>
  );
}

/** Values as text, with a live view of the drawer they make. */
export function ContentsFields({
  category,
  bands,
  text,
  each,
  onText,
  onEach,
}: {
  category: CategoryId;
  bands?: Bands;
  text: string;
  each: string;
  onText: (s: string) => void;
  onEach: (s: string) => void;
}) {
  const parts = parsePartsText(text, category, Number(each) || 0);
  const presets = PRESETS.filter((p) => p.category === category);
  const total = parts.reduce((n, p) => n + p.quantity, 0);
  return (
    <div className="flex flex-col gap-3">
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Common kits:</span>
          {presets.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onText(p.text);
                onEach(String(p.each));
              }}
            >
              {p.name}
            </Button>
          ))}
        </div>
      )}
      <Field
        label={category === 'kit' ? 'Parts' : 'Values'}
        hint="Separate with commas. Write x15 after one when its count is different."
      >
        <Textarea
          name="parts"
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder={
            category === 'kit'
              ? 'Arduino Uno x1, PIR sensor x2, Jumper wires x40'
              : '10k, 22k, 47k x15'
          }
          rows={3}
        />
      </Field>
      <Field label="Pieces of each" className="w-36">
        <Input
          name="each"
          inputMode="numeric"
          value={each}
          onChange={(e) => onEach(e.target.value)}
        />
      </Field>
      {parts.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm text-muted-foreground">
            {entryCount(category, parts.length)}, {plural(total, 'piece')}
          </p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-1 rounded-lg bg-secondary p-1.5">
            {parts.map((p) => (
              <li
                key={p.label}
                className="flex flex-col items-center rounded-md bg-card px-1 pt-1.5 pb-1"
              >
                <ValueArt
                  of={{ kind: category, bands }}
                  label={p.label}
                  className="h-8 w-12"
                />
                <span className="mt-1 w-full truncate text-center text-xs leading-tight font-semibold">
                  {p.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PurchaseFields({
  purchase,
  today,
  quantityName = 'quantity',
  url,
  title,
}: {
  purchase?: Purchase;
  today: string;
  quantityName?: string;
  /** Set when the form has its own link field. */
  url?: string;
  title?: string;
}) {
  const settings = useSettings();
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Field label="Total paid">
          <Input
            name="price"
            inputMode="decimal"
            autoComplete="off"
            placeholder="3.49"
            defaultValue={
              purchase?.priceCents == null
                ? undefined
                : (purchase.priceCents / 100).toFixed(2)
            }
          />
        </Field>
        <Field label="Currency">
          <Picker
            name="currency"
            defaultValue={purchase?.currency ?? settings.currency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
        </Field>
      </div>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Field label="Bought on">
          <DatePicker
            name="boughtOn"
            defaultValue={purchase?.boughtOn ?? today}
            empty="Date unknown"
          />
        </Field>
        <Field label="How many">
          <Input
            name={quantityName}
            inputMode="numeric"
            defaultValue={purchase?.quantity ?? 1}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Store">
          <SuggestInput
            name="store"
            defaultValue={purchase?.store ?? settings.store}
            items={['AliExpress', 'eMAG', 'OLX', 'Amazon', 'Comet']}
          />
        </Field>
        <Field label="Order number">
          <Input
            name="orderNo"
            defaultValue={purchase?.orderNo}
            autoComplete="off"
          />
        </Field>
      </div>
      {url === undefined ? (
        <Field label="Link">
          <Input name="url" defaultValue={purchase?.url} inputMode="url" />
        </Field>
      ) : (
        <input type="hidden" name="url" value={url} />
      )}
      <input
        type="hidden"
        name="title"
        value={title ?? purchase?.title ?? ''}
      />
    </div>
  );
}
