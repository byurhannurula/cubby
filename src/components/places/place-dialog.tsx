'use client';

import { PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { ConfirmButton } from '@/components/app/confirm-button';
import { Field, FormError } from '@/components/app/field';
import { FormDialog } from '@/components/app/form-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Place } from '@/core/types';
import { useSubmit } from '@/hooks/use-submit';
import { deletePlace, savePlace } from '@/server/actions';

export function PlaceDialog({ place }: { place?: Place }) {
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title={place ? 'Edit place' : 'Add place'}
      open={open}
      onOpenChange={setOpen}
      trigger={
        place ? (
          <Button variant="ghost" size="icon">
            <PencilIcon aria-hidden />
            <span className="sr-only">Edit {place.name}</span>
          </Button>
        ) : (
          <Button variant="outline">
            <PlusIcon aria-hidden /> Add place
          </Button>
        )
      }
    >
      <PlaceForm place={place} onDone={() => setOpen(false)} />
    </FormDialog>
  );
}

function PlaceForm({ place, onDone }: { place?: Place; onDone: () => void }) {
  const { error, saving, onSubmit } = useSubmit(
    (form) => savePlace(place?.id ?? null, form),
    onDone,
  );
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <Field label="Name">
        <Input
          name="name"
          required
          defaultValue={place?.name}
          placeholder="Drawer cabinet"
        />
      </Field>
      <Field label="Where it stands">
        <Input
          name="notes"
          defaultValue={place?.notes}
          placeholder="Office, left of the desk"
        />
      </Field>
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        {place && (
          <ConfirmButton
            trigger={
              <Button type="button" variant="destructive">
                Delete
              </Button>
            }
            title={`Delete ${place.name}?`}
            description="The items stay, but they no longer have a place."
            action="Delete place"
            onConfirm={() => deletePlace(place.id)}
          />
        )}
        <Button type="submit" className="flex-1" disabled={saving}>
          Save place
        </Button>
      </div>
    </form>
  );
}
