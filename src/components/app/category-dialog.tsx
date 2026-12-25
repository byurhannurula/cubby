'use client';

import { PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CATEGORIES,
  type Category,
  type CategoryId,
  DEFAULT_GROUP,
  groupsOf,
} from '@/core/categories';
import { useSubmit } from '@/hooks/use-submit';
import { cn } from '@/lib/utils';
import { deleteCategory, saveCategory } from '@/server/actions';

import { useCategories } from './app-data';
import { ConfirmButton } from './confirm-button';
import { Field, FormError } from './field';
import { FormDialog } from './form-dialog';
import { PartArt } from './part-art';
import { SuggestInput } from './suggest-input';

export function CategoryDialog({
  category,
  onSaved,
}: {
  category?: Category;
  onSaved?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title={category ? 'Edit category' : 'New category'}
      open={open}
      onOpenChange={setOpen}
      trigger={
        category ? (
          <Button variant="ghost" size="icon">
            <PencilIcon aria-hidden />
            <span className="sr-only">Edit {category.label}</span>
          </Button>
        ) : (
          <Button type="button" variant="outline">
            <PlusIcon aria-hidden /> New category
          </Button>
        )
      }
    >
      <CategoryForm
        category={category}
        onDone={(id) => {
          setOpen(false);
          onSaved?.(id);
        }}
      />
    </FormDialog>
  );
}

function CategoryForm({
  category,
  onDone,
}: {
  category?: Category;
  onDone: (id: string) => void;
}) {
  const [kind, setKind] = useState<CategoryId>(category?.kind ?? 'other');
  const groups = groupsOf(useCategories());
  const rowId = category ? Number(category.id.replace('own-', '')) : null;
  const { error, saving, onSubmit } = useSubmit(
    (form) => saveCategory(rowId, form),
    (result) => onDone(result.category),
  );
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <Field label="Name">
        <Input
          name="label"
          required
          defaultValue={category?.label}
          placeholder="Antennas"
          autoComplete="off"
        />
      </Field>
      <Field label="Group" hint="Choose one or type a new one.">
        <SuggestInput
          name="group"
          items={groups}
          defaultValue={category?.group}
          placeholder={DEFAULT_GROUP}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[15px] font-semibold">
          Drawing for items without a photo
        </legend>
        <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-plate p-1.5 sm:grid-cols-6">
          {CATEGORIES.map((c) => (
            <label
              key={c.id}
              title={c.label}
              className={cn(
                'flex cursor-pointer items-center justify-center rounded-md border-2 border-transparent bg-plate-cell p-2 has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                kind === c.id && 'border-brand',
              )}
            >
              <input
                type="radio"
                name="kind"
                value={c.id}
                checked={kind === c.id}
                onChange={() => setKind(c.id)}
                className="sr-only"
              />
              <PartArt category={c.id} className="h-8 w-full" />
              <span className="sr-only">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        {category && rowId && (
          <ConfirmButton
            trigger={
              <Button type="button" variant="destructive">
                Delete
              </Button>
            }
            title={`Delete ${category.label}?`}
            description="Its items stay and move to Other."
            action="Delete category"
            onConfirm={() => deleteCategory(rowId)}
          />
        )}
        <Button type="submit" className="flex-1" disabled={saving}>
          Save category
        </Button>
      </div>
    </form>
  );
}
