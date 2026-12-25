'use client';

import { useEffect, useRef, useState } from 'react';

import { useCategories } from '@/components/app/app-data';
import { Field, FormError } from '@/components/app/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { findCategory } from '@/core/categories';
import type { FullItem } from '@/core/types';
import { useSubmit } from '@/hooks/use-submit';
import { updateItem } from '@/server/actions';

import {
  CategoryField,
  DetailsFields,
  MoreFields,
  PlaceFields,
} from './form-parts';
import { PanelHeader } from './side-panel';

export function EditForm({
  item,
  places,
  onDone,
}: {
  item: FullItem;
  places: string[];
  onDone: () => void;
}) {
  const categories = useCategories();
  const [category, setCategory] = useState(item.category);
  const { error, saving, onSubmit } = useSubmit(
    (form) => updateItem(item.id, form),
    onDone,
  );
  // The button that opened this form is gone, and the focus with it.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => form.current?.focus(), []);

  return (
    <>
      <PanelHeader title="Edit item" description={item.name} />
      <form
        ref={form}
        tabIndex={-1}
        className="flex flex-1 flex-col gap-5 px-5 pb-5 outline-none"
        onSubmit={onSubmit}
      >
        <Field label="Name">
          <Input name="name" required defaultValue={item.name} />
        </Field>
        <CategoryField value={category} onChange={setCategory} />
        <PlaceFields places={places} item={item} />
        <DetailsFields
          kind={findCategory(categories, category).kind}
          details={item.details}
        />
        <Field
          label="Warn at"
          className="w-44"
          hint={item.isKit ? 'Pieces left of any value' : 'Pieces left'}
        >
          <Input
            name="lowAt"
            inputMode="numeric"
            placeholder="None"
            defaultValue={item.lowAt ?? ''}
          />
        </Field>
        <MoreFields item={item} />
        <FormError>{error}</FormError>
        <div className="mt-auto flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={saving}>
            Save item
          </Button>
        </div>
      </form>
    </>
  );
}
