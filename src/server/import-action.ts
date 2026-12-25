'use server';

import { after } from 'next/server';
import { z } from 'zod';

import {
  CATEGORY_IDS,
  type CategoryId,
  DEFAULT_GROUP,
  ownId,
} from '@/core/categories';
import { type ImportRow, isRemote } from '@/core/import';
import { LIMITS } from '@/core/limits';
import { CURRENCIES } from '@/core/money';

import { getDb } from './db/connection';
import * as t from './db/schema';
import { saveRemoteImage } from './images';
import { getCategories, getSettings } from './queries';
import {
  attachImage,
  day,
  Details,
  insertParts,
  placeIdFor,
  Quantity,
  refresh,
  text,
} from './writes';

function categoryIdFor(label: string, kind: CategoryId): string {
  const known = getCategories().find(
    (c) => c.label.toLowerCase() === label.toLowerCase(),
  );
  if (known) return known.id;
  return ownId(
    getDb()
      .insert(t.category)
      .values({ label, group: DEFAULT_GROUP, kind })
      .returning()
      .get().id,
  );
}

const Row = z.object({
  name: z.string().min(1).max(LIMITS.name),
  title: text(LIMITS.title),
  category: text(LIMITS.category),
  newCategory: text(LIMITS.category),
  kind: z.enum(CATEGORY_IDS),
  details: Details,
  // Joined from many lines, so longer than one cell.
  values: z.string().max(50_000),
  each: Quantity,
  quantity: Quantity,
  place: text(LIMITS.place),
  slot: text(LIMITS.slot),
  serial: text(LIMITS.serial),
  warrantyUntil: day,
  notes: text(LIMITS.notes),
  boughtOn: day,
  priceCents: z.int().min(0).nullable(),
  currency: z.enum(CURRENCIES),
  orderNo: text(LIMITS.orderNo),
  store: text(LIMITS.store),
  url: text(LIMITS.url),
  photos: z.array(z.string().max(1000)).max(20),
});

/**
 * Adds rows and never replaces anything. Same name and product link: another
 * purchase of a known item. The link alone is not enough, because one listing
 * sells many versions. A row that is here already is skipped, so a file can be
 * corrected and imported again.
 *
 * Returns the item for each row that still needs its photo files; the
 * browser then uploads those one item at a time.
 */
export async function importRows(input: ImportRow[]) {
  const rows = z.array(Row).max(5000).parse(input);
  const db = getDb();
  const remote: { itemId: number; url: string }[] = [];
  const needPhotos: { row: number; itemId: number }[] = [];
  let added = 0;
  let skipped = 0;
  db.transaction(() => {
    const purchases = db.select().from(t.purchase).all();
    const nameOf = new Map(
      db
        .select()
        .from(t.item)
        .all()
        .map((i) => [i.id, i.name.toLowerCase()]),
    );
    // Only items from before: two rows of one file are two things.
    const before = new Map([...nameOf].map(([id, name]) => [name, id]));
    const settings = getSettings();
    const withPhotos = new Set(
      db
        .select()
        .from(t.image)
        .all()
        .map((i) => i.itemId),
    );
    rows.forEach((r, row) => {
      const name = r.name.toLowerCase();
      const hasPurchase =
        r.priceCents !== null ||
        [r.url, r.orderNo, r.boughtOn, r.store].some(Boolean);
      const same = purchases.find(
        (p) =>
          p.title === r.title &&
          p.boughtOn === r.boughtOn &&
          p.orderNo === r.orderNo &&
          p.url === r.url &&
          p.priceCents === r.priceCents &&
          nameOf.get(p.itemId) === name,
      )?.itemId;
      const known = hasPurchase ? same : before.get(name);
      let itemId =
        known ??
        purchases.find(
          (p) => r.url && p.url === r.url && nameOf.get(p.itemId) === name,
        )?.itemId;
      if (known) skipped++;
      else added++;
      if (!itemId) {
        itemId = db
          .insert(t.item)
          .values({
            name: r.name,
            category: r.newCategory
              ? categoryIdFor(r.newCategory, r.kind)
              : r.category,
            details: r.details,
            isKit: r.values !== '',
            bands: settings.bands,
            lowAt: settings.lowAt,
            quantity: r.quantity,
            placeId: placeIdFor(r.place),
            slot: r.slot,
            serial: r.serial,
            warrantyUntil: r.warrantyUntil,
            notes: r.notes,
          })
          .returning({ id: t.item.id })
          .get().id;
        if (r.values) insertParts(itemId, r.values, r.each);
        nameOf.set(itemId, name);
      }
      if (!known && hasPurchase) {
        purchases.push(
          db
            .insert(t.purchase)
            .values({
              itemId,
              title: r.title,
              boughtOn: r.boughtOn,
              priceCents: r.priceCents,
              currency: r.currency,
              quantity: Math.max(1, r.quantity),
              orderNo: r.orderNo,
              store: r.store,
              url: r.url,
            })
            .returning()
            .get(),
        );
      }
      if (!withPhotos.has(itemId) && r.photos.length) {
        withPhotos.add(itemId);
        needPhotos.push({ row, itemId });
        for (const url of r.photos)
          if (isRemote(url)) remote.push({ itemId, url });
      }
    });
  });
  refresh();
  // Hundreds of downloads would hold the page for minutes.
  after(async () => {
    for (const p of remote) {
      const file = await saveRemoteImage(p.url);
      if (!file) continue;
      // The item can be deleted while the queue runs; the others go on.
      await attachImage(p.itemId, file).catch(console.warn);
    }
  });
  return { added, skipped, downloads: remote.length, needPhotos };
}
