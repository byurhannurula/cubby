import 'server-only';

import { asc, desc } from 'drizzle-orm';
import { cache } from 'react';

import { type Category, findCategory, withOwn } from '@/core/categories';
import { DEFAULT_SETTINGS, type Settings } from '@/core/settings';
import type { FullItem, Place } from '@/core/types';

import { getDb } from './db/connection';
import * as t from './db/schema';

/**
 * Loads everything on purpose: a home inventory is a few hundred rows, and
 * the client then searches without a round trip. One call per request, so
 * the layout and the page send the same list only once.
 */
export const getItems = cache((): FullItem[] => {
  const db = getDb();
  const parts = Map.groupBy(
    db.select().from(t.part).orderBy(asc(t.part.position)).all(),
    (p) => p.itemId,
  );
  const purchases = Map.groupBy(
    db
      .select()
      .from(t.purchase)
      .orderBy(desc(t.purchase.boughtOn), desc(t.purchase.id))
      .all(),
    (p) => p.itemId,
  );
  const images = Map.groupBy(
    db
      .select()
      .from(t.image)
      .orderBy(asc(t.image.position), asc(t.image.id))
      .all(),
    (i) => i.itemId,
  );
  const categories = getCategories();
  const places = new Map(getPlaces().map((p) => [p.id, p.name]));
  return db
    .select()
    .from(t.item)
    .orderBy(desc(t.item.createdAt), desc(t.item.id))
    .all()
    .map((i) => {
      const category = findCategory(categories, i.category);
      return {
        ...i,
        category: category.id,
        categoryLabel: category.label,
        kind: category.kind,
        placeName: places.get(i.placeId ?? -1) ?? '',
        parts: parts.get(i.id) ?? [],
        purchases: purchases.get(i.id) ?? [],
        images: (images.get(i.id) ?? []).map((x) => x.file),
      };
    });
});

export function getPlaces(): Place[] {
  return getDb().select().from(t.place).orderBy(asc(t.place.name)).all();
}

export function getCategories(): Category[] {
  return withOwn(
    getDb().select().from(t.category).orderBy(asc(t.category.label)).all(),
  );
}

export const getSettings = (): Settings => ({
  ...DEFAULT_SETTINGS,
  ...getDb().select().from(t.settings).get()?.data,
});
