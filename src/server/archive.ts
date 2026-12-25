import 'server-only';

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';

import { CATEGORY_IDS } from '@/core/categories';
import { toCsv } from '@/core/csv';
import { writeDetails } from '@/core/import';
import { CURRENCIES, inEur, levToEur } from '@/core/money';
import { piecesIn } from '@/core/types';

import { backupTo } from './db/backup';
import { getDb, imagesDir } from './db/connection';
import * as t from './db/schema';
import { clearThumbs, IMAGE_FILE } from './images';
import { getItems } from './queries';
import { SettingsFields } from './settings-fields';

const id = z.int().positive();
const count = z.int().min(0);

const Snapshot = z.object({
  app: z.literal('cubby'),
  version: z.literal(1),
  exportedAt: z.string(),
  categories: z
    .array(
      z.object({
        id,
        label: z.string(),
        group: z.string(),
        kind: z.enum(CATEGORY_IDS),
      }),
    )
    .default([]),
  places: z.array(z.object({ id, name: z.string(), notes: z.string() })),
  items: z.array(
    z.object({
      id,
      name: z.string(),
      category: z.string(),
      // Absent in backups made before details existed.
      details: z
        .array(z.object({ name: z.string(), value: z.string() }))
        .default([]),
      isKit: z.boolean(),
      quantity: count,
      bands: z.union([z.literal(0), z.literal(4), z.literal(5)]).default(5),
      lowAt: count.nullable(),
      placeId: id.nullable(),
      slot: z.string(),
      notes: z.string(),
      serial: z.string(),
      warrantyUntil: z.string(),
      createdAt: z.string(),
    }),
  ),
  parts: z.array(
    z.object({
      id,
      itemId: id,
      label: z.string(),
      quantity: count,
      position: count,
    }),
  ),
  settings: SettingsFields.partial().default({}),
  purchases: z.array(
    z
      .object({
        id,
        itemId: id,
        boughtOn: z.string(),
        store: z.string(),
        orderNo: z.string(),
        url: z.string(),
        title: z.string(),
        quantity: count,
        priceCents: count.nullable(),
        // Backups from before EUR and USD only can hold lev.
        currency: z.enum([...CURRENCIES, 'BGN']),
      })
      .transform(({ currency, priceCents, ...p }) =>
        currency === 'BGN'
          ? {
              ...p,
              currency: 'EUR' as const,
              priceCents: priceCents === null ? null : levToEur(priceCents),
            }
          : { ...p, currency, priceCents },
      ),
  ),
  images: z.array(
    z.object({
      id,
      itemId: id,
      file: z.string().regex(IMAGE_FILE),
      position: count,
    }),
  ),
});

export function snapshot() {
  const db = getDb();
  return {
    app: 'cubby' as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    settings: db.select().from(t.settings).get()?.data ?? {},
    categories: db.select().from(t.category).all(),
    places: db.select().from(t.place).all(),
    items: db.select().from(t.item).all(),
    parts: db.select().from(t.part).all(),
    purchases: db.select().from(t.purchase).all(),
    images: db.select().from(t.image).all(),
  };
}

export function purchasesCsv() {
  return toCsv([
    [
      'Date',
      'Item',
      'Price',
      'Currency',
      'Price EUR',
      'Quantity',
      'Store',
      'Order No',
      'Link',
      'Shop title',
      'Category',
    ],
    ...getItems()
      .flatMap((i) => i.purchases.map((p) => ({ i, p })))
      .toSorted((a, b) => b.p.boughtOn.localeCompare(a.p.boughtOn))
      .map(({ i, p }) => [
        p.boughtOn,
        i.name,
        p.priceCents === null ? '' : (p.priceCents / 100).toFixed(2),
        p.currency,
        p.priceCents === null ? '' : ((inEur(p) ?? 0) / 100).toFixed(2),
        p.quantity,
        p.store,
        p.orderNo,
        p.url,
        p.title,
        i.categoryLabel,
      ]),
  ]);
}

export function itemsCsv() {
  return toCsv([
    [
      'Item',
      'Category',
      'Value',
      'Quantity',
      'Place',
      'Slot',
      'Serial',
      'Warranty until',
      'Details',
      'Notes',
      'Photos',
    ],
    ...getItems().flatMap((i) => {
      const line = (value: string, quantity: number) => [
        i.name,
        i.categoryLabel,
        value,
        quantity,
        i.placeName,
        i.slot,
        i.serial,
        i.warrantyUntil,
        writeDetails(i.details),
        i.notes,
        i.images.map((f) => `images/${f}`).join('; '),
      ];
      return i.isKit && i.parts.length
        ? i.parts.map((p) => line(p.label, p.quantity))
        : [line('', piecesIn(i))];
    }),
  ]);
}

export function buildArchive(): Uint8Array<ArrayBuffer> {
  const data = snapshot();
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {
    'cubby.json': strToU8(JSON.stringify(data, null, 2)),
    'items.csv': strToU8(itemsCsv()),
    'purchases.csv': strToU8(purchasesCsv()),
  };
  for (const { file } of data.images) {
    try {
      // WebP does not compress further.
      files[`images/${file}`] = [
        readFileSync(path.join(imagesDir(), file)),
        { level: 0 },
      ];
    } catch {
      console.warn(`Photo ${file} is missing on disk`);
    }
  }
  // Its buffer is never shared, which the type cannot say.
  return zipSync(files) as Uint8Array<ArrayBuffer>;
}

/**
 * Replaces everything. The old database is copied to backups first, and the
 * old photos stay on disk so that copy remains complete.
 */
export async function restoreArchive(bytes: Uint8Array) {
  const files = unzipSync(bytes);
  const json = files['cubby.json'];
  if (!json) throw new Error('No cubby.json in this ZIP');
  const data = Snapshot.parse(JSON.parse(strFromU8(json)));

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await backupTo(`before-restore-${stamp}.db`);

  const db = getDb();
  for (const { file } of data.images) {
    const content = files[`images/${file}`];
    if (content) writeFileSync(path.join(imagesDir(), file), content);
  }
  db.transaction((tx) => {
    for (const table of [
      t.image,
      t.purchase,
      t.part,
      t.item,
      t.place,
      t.category,
    ])
      tx.delete(table).run();
    tx.insert(t.settings)
      .values({ id: 1, data: data.settings })
      .onConflictDoUpdate({
        target: t.settings.id,
        set: { data: data.settings },
      })
      .run();
    for (const r of data.categories) tx.insert(t.category).values(r).run();
    for (const r of data.places) tx.insert(t.place).values(r).run();
    for (const r of data.items) tx.insert(t.item).values(r).run();
    for (const r of data.parts) tx.insert(t.part).values(r).run();
    for (const r of data.purchases) tx.insert(t.purchase).values(r).run();
    for (const r of data.images) tx.insert(t.image).values(r).run();
  });
  await clearThumbs();
  return data.items.length;
}
