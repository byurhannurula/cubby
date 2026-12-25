'use client';

import { LinkIcon, Loader2Icon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from 'react';
import { toast } from 'sonner';

import { useCategories, useSettings } from '@/components/app/app-data';
import { BandsField } from '@/components/app/bands-field';
import { Field, FormError } from '@/components/app/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { findCategory } from '@/core/categories';
import { useSubmit } from '@/hooks/use-submit';
import { photosFailed, uploadPhotos } from '@/lib/upload-photos';
import { cn } from '@/lib/utils';
import { createItem, lookupListing } from '@/server/actions';

import {
  CategoryField,
  ContentsFields,
  DetailsFields,
  MoreFields,
  PlaceFields,
  PurchaseFields,
} from './form-parts';
import { usePanel } from './panel-state';
import { PanelHeader } from './side-panel';

const NOTHING_FOUND = { url: '', title: '', image: '' };

export function AddForm({
  places,
  today,
  initialName = '',
  initialLink = '',
}: {
  places: string[];
  today: string;
  initialName?: string;
  /** Read at once, as if it was pasted. */
  initialLink?: string;
}) {
  const categories = useCategories();
  const [link, setLink] = useState(initialLink);
  const [found, setFound] = useState(NOTHING_FOUND);
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState(
    useSearchParams().get('c') ?? 'other',
  );
  const [isKit, setIsKit] = useState(false);
  const [text, setText] = useState('');
  const [each, setEach] = useState('20');
  const settings = useSettings();
  const [bands, setBands] = useState(settings.bands);
  const [looking, startLooking] = useTransition();
  const { openItem } = usePanel();

  const wanted = useRef(initialLink);

  const changeLink = (value: string) => {
    setLink(value);
    wanted.current = value;
    // Or the photo of the last product would go with this one.
    setFound(NOTHING_FOUND);
  };
  const lookup = (value: string) => {
    if (!value.trim()) return;
    wanted.current = value;
    startLooking(async () => {
      const listing = await lookupListing(value).catch(() => null);
      if (wanted.current !== value) return;
      if (!listing) {
        toast.error(
          'AliExpress did not return this listing. Fill in the details yourself.',
        );
        return;
      }
      setFound(listing);
      setName(listing.name);
      setCategory(listing.category);
      setIsKit(
        /\b(kit|assorted|assortment|values|kinds)\b/i.test(listing.title),
      );
    });
  };

  const readInitial = useEffectEvent(() => lookup(initialLink));
  useEffect(() => readInitial(), []);

  const { kind } = findCategory(categories, category);
  const changeCategory = (id: string) => {
    setCategory(id);
    if (findCategory(categories, id).kind === 'kit') setIsKit(true);
  };

  const { error, saving, onSubmit } = useSubmit(
    async (form) => {
      const photos = form.getAll('photos') as File[];
      form.delete('photos');
      const result = await createItem(form);
      if (!result.ok) return result;
      const failed = await uploadPhotos(
        result.id,
        photos.filter((f) => f.size > 0),
      );
      if (failed) toast.error(photosFailed(failed));
      if (result.warning) toast.warning(result.warning);
      return result;
    },
    ({ id }) => {
      toast.success(`${name} added`);
      // With the new list, or the panel would close for a moment.
      startTransition(() => openItem(id));
    },
  );

  return (
    <>
      <PanelHeader title="Add item" description="Only the name is required." />
      <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-5 px-5">
        <div className="flex gap-3 rounded-xl border p-3">
          {found.image && (
            // oxlint-disable-next-line nextjs/no-img-element
            <img
              src={found.image}
              alt=""
              className="size-20 shrink-0 rounded-lg object-cover"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="min-w-0 flex-1">
            <Field
              label="AliExpress link"
              hint={
                found.title || 'Paste it to fill in the name, photo and type.'
              }
            >
              <Input
                value={link}
                inputMode="url"
                autoComplete="off"
                placeholder="https://www.aliexpress.com/item/..."
                onChange={(e) => changeLink(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (!/^https?:|aliexpress/i.test(pasted)) return;
                  // The whole field, so the text and the lookup agree.
                  e.preventDefault();
                  changeLink(pasted.trim());
                  lookup(pasted.trim());
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  lookup(link);
                }}
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              className="mt-2"
              disabled={looking || !link.trim()}
              onClick={() => lookup(link)}
            >
              {looking ? (
                <Loader2Icon className="animate-spin" aria-hidden />
              ) : (
                <LinkIcon aria-hidden />
              )}
              {looking ? 'Reading' : 'Fill in'}
            </Button>
          </div>
        </div>
        <input type="hidden" name="remoteImage" value={found.image} />

        <Field label="Name">
          <Input
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Metal film resistor kit"
            autoComplete="off"
          />
        </Field>
        <CategoryField value={category} onChange={changeCategory} />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1.5 font-semibold">What is in it</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                [
                  'no',
                  'One kind of thing',
                  'A cable, a device, a bag of one part',
                ],
                [
                  'yes',
                  'A kit with contents',
                  'Resistor values, or mixed parts',
                ],
              ] as const
            ).map(([value, title, hint]) => {
              const checked = isKit === (value === 'yes');
              return (
                <label
                  key={value}
                  className={cn(
                    'cursor-pointer rounded-xl border bg-card p-3 has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                    checked && 'border-primary ring-1 ring-primary',
                  )}
                >
                  <input
                    type="radio"
                    name="isKit"
                    value={value}
                    checked={checked}
                    onChange={() => setIsKit(value === 'yes')}
                    className="sr-only"
                  />
                  <span className="block leading-tight font-semibold">
                    {title}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-muted-foreground">
                    {hint}
                  </span>
                </label>
              );
            })}
          </div>
          {kind === 'resistor' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Resistor type</span>
              <BandsField value={bands} onChange={setBands} />
            </div>
          )}
          {isKit ? (
            <ContentsFields
              category={kind}
              bands={bands}
              text={text}
              each={each}
              onText={setText}
              onEach={setEach}
            />
          ) : (
            <Field label="Quantity" className="w-36">
              <Input name="quantity" inputMode="numeric" defaultValue="1" />
            </Field>
          )}
        </fieldset>

        <PlaceFields places={places} />
        <DetailsFields kind={kind} />

        <fieldset className="border-t pt-4">
          <legend className="float-left mb-3 w-full font-semibold">
            Purchase
          </legend>
          <div className="clear-both">
            <PurchaseFields
              today={today}
              quantityName="purchaseQuantity"
              url={found.url || link}
              title={found.title}
            />
          </div>
        </fieldset>

        <details className="border-t pt-4">
          <summary className="cursor-pointer font-semibold">
            Photos, warranty and notes
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Your photos">
              <Input
                type="file"
                name="photos"
                accept="image/*"
                multiple
                className="py-1.5"
              />
            </Field>
            <Field label="Warn at" className="w-36" hint="Pieces left">
              <Input
                name="lowAt"
                inputMode="numeric"
                placeholder="None"
                defaultValue={settings.lowAt ?? undefined}
              />
            </Field>
            <MoreFields />
            <Field label="Notes">
              <Textarea name="notes" rows={3} />
            </Field>
          </div>
        </details>

        <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-3 border-t bg-card px-5 py-3">
          <FormError>{error}</FormError>
          <Button type="submit" className="h-11 text-base" disabled={saving}>
            {saving ? 'Adding' : 'Add item'}
          </Button>
        </div>
      </form>
    </>
  );
}
