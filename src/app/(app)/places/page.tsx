import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Page, PageTitle } from '@/components/app/page';
import { ItemRow } from '@/components/items/item-card';
import { PlaceDialog } from '@/components/places/place-dialog';
import { getItems, getPlaces, getSettings } from '@/server/queries';

export const metadata: Metadata = { title: 'Places' };

export default function PlacesPage() {
  // Hidden in Settings until there is a storage system to describe.
  if (!getSettings().showPlaces) redirect('/settings');
  const items = getItems();
  const places = getPlaces();
  const groups = [
    ...places.map((place) => ({
      place,
      items: items
        .filter((i) => i.placeId === place.id)
        // Numeric, so A10 comes after A2.
        .toSorted((a, b) =>
          a.slot.localeCompare(b.slot, 'en', { numeric: true }),
        ),
    })),
    { place: null, items: items.filter((i) => i.placeId === null) },
  ];
  return (
    <Page>
      <PageTitle title="Places">
        <PlaceDialog />
      </PageTitle>
      {places.length === 0 && (
        <p className="mb-6 max-w-prose text-muted-foreground">
          A place is a cabinet, a shelf or a box. Add one here, or type a new
          name when you add an item.
        </p>
      )}
      <div className="grid items-start gap-6 min-[1500px]:grid-cols-2">
        {groups.map(({ place, items: list }) => {
          if (!place && list.length === 0) return null;
          return (
            <section key={place?.id ?? 'none'}>
              <div className="mb-2 flex items-center gap-1">
                <div>
                  <h2 className="text-base title-type">
                    {place?.name ?? 'No place yet'}
                  </h2>
                  {place?.notes && (
                    <p className="text-muted-foreground">{place.notes}</p>
                  )}
                </div>
                {place && <PlaceDialog place={place} />}
              </div>
              <div className="divide-y overflow-hidden rounded-xl border bg-card">
                {list.length === 0 ? (
                  <p className="px-4 py-3 text-muted-foreground">Empty</p>
                ) : (
                  list.map((i) => <ItemRow key={i.id} item={i} />)
                )}
              </div>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
