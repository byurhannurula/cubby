import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { CATEGORY_IDS } from '../../core/categories';
import { CURRENCIES } from '../../core/money';
import type { Settings } from '../../core/settings';
import type { Detail } from '../../core/types';
import type { Bands } from '../../core/values';

/** One row; missing keys fall back to the defaults. */
export const settings = sqliteTable('settings', {
  id: integer().primaryKey(),
  data: text({ mode: 'json' }).$type<Partial<Settings>>().notNull(),
});

export const place = sqliteTable('place', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull().unique(),
  notes: text().notNull().default(''),
});

export const category = sqliteTable('category', {
  id: integer().primaryKey({ autoIncrement: true }),
  label: text().notNull().unique(),
  group: text().notNull(),
  kind: text({ enum: CATEGORY_IDS }).notNull(),
});

export const item = sqliteTable(
  'item',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    name: text().notNull(),
    // A built-in id, or "own-<id>" for a row of the category table.
    category: text().notNull(),
    isKit: integer({ mode: 'boolean' }).notNull().default(false),
    // Unused for kits: their count is the sum of their parts.
    quantity: integer().notNull().default(1),
    bands: integer().$type<Bands>().notNull().default(5),
    lowAt: integer(),
    placeId: integer().references(() => place.id, { onDelete: 'set null' }),
    slot: text().notNull().default(''),
    notes: text().notNull().default(''),
    details: text({ mode: 'json' }).$type<Detail[]>().notNull().default([]),
    serial: text().notNull().default(''),
    warrantyUntil: text().notNull().default(''),
    createdAt: text()
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('item_place').on(t.placeId)],
);

export const part = sqliteTable(
  'part',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    itemId: integer()
      .notNull()
      .references(() => item.id, { onDelete: 'cascade' }),
    label: text().notNull(),
    quantity: integer().notNull(),
    position: integer().notNull(),
  },
  (t) => [index('part_item').on(t.itemId)],
);

export const purchase = sqliteTable(
  'purchase',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    itemId: integer()
      .notNull()
      .references(() => item.id, { onDelete: 'cascade' }),
    // Empty when the day is not known any more.
    boughtOn: text().notNull(),
    store: text().notNull().default(''),
    orderNo: text().notNull().default(''),
    url: text().notNull().default(''),
    // The shop's own title, kept because listings disappear.
    title: text().notNull().default(''),
    quantity: integer().notNull().default(1),
    // Total paid for this line, not per piece. Null when it is not known.
    priceCents: integer(),
    currency: text({ enum: CURRENCIES }).notNull().default('EUR'),
  },
  (t) => [index('purchase_item').on(t.itemId)],
);

export const image = sqliteTable(
  'image',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    itemId: integer()
      .notNull()
      .references(() => item.id, { onDelete: 'cascade' }),
    file: text().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [index('image_item').on(t.itemId)],
);
