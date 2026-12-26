import 'server-only';

import { eq, max, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { findCategory } from '@/core/categories';
import { LIMITS, MAX_QUANTITY } from '@/core/limits';
import { parsePartsText } from '@/core/parts';
import { asChecked, isUnchecked } from '@/core/types';

import { getDb } from './db/connection';
import * as t from './db/schema';
import { deleteImageFiles, saveImage } from './images';
import { getCategories } from './queries';

// Shared by the action files. Not exported from them: every export of a
// 'use server' file can be called from the browser.

type Failure = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Failure;

export const fail = (error: string): Failure => ({ ok: false, error });

export const firstIssue = (e: z.ZodError) =>
  e.issues[0]?.message ?? 'Check the form and try again.';

/** The list is in the layout, so every page shows the change. */
export const refresh = () => revalidatePath('/', 'layout');

export const Id = z.int().positive();
export const Quantity = z.int().min(0).max(MAX_QUANTITY);
export const text = (limit: number) => z.string().trim().max(limit).default('');
export const day = z.union([z.literal(''), z.iso.date()]).default('');

export const ItemName = z
  .string()
  .trim()
  .min(1, 'Give the item a name.')
  .max(LIMITS.name, 'The name is too long.');
export const ItemCategory = z
  .string()
  .refine(
    (id) => getCategories().some((c) => c.id === id),
    'Choose a category.',
  );

/**
 * The buttons send a step and only a typed number replaces the count, so a
 * page that was open for hours cannot undo a change from the phone.
 */
export const QuantityChange = z.union([
  z.strictObject({ by: z.int().min(-MAX_QUANTITY).max(MAX_QUANTITY) }),
  z.strictObject({ to: Quantity }),
]);
export type QuantityChange = z.infer<typeof QuantityChange>;

export function nextQuantity(change: QuantityChange) {
  const c = QuantityChange.parse(change);
  return 'to' in c
    ? c.to
    : sql<number>`max(0, min(${MAX_QUANTITY}, quantity + ${c.by}))`;
}

/** A person set or confirmed the count, so the import warning goes away. */
export function markChecked(itemId: number) {
  const db = getDb();
  const row = db
    .select({ details: t.item.details })
    .from(t.item)
    .where(eq(t.item.id, itemId))
    .get();
  if (!row || !isUnchecked(row)) return;
  db.update(t.item)
    .set({ details: asChecked(row.details) })
    .where(eq(t.item.id, itemId))
    .run();
}

/** Rows left half empty are dropped, not refused. */
export const Details = z
  .array(
    z.object({
      name: z
        .string()
        .trim()
        .max(LIMITS.detailName, 'A detail name is too long.'),
      value: z
        .string()
        .trim()
        .max(LIMITS.detailValue, 'A detail is too long. Use Notes for it.'),
    }),
  )
  .max(100)
  .transform((list) => list.filter((d) => d.name && d.value));

/** Typing a new place name creates the place. */
export function placeIdFor(name: string): number | null {
  if (!name) return null;
  const db = getDb();
  const found = db
    .select()
    .from(t.place)
    .all()
    .find((p) => p.name.toLowerCase() === name.toLowerCase());
  return (
    found?.id ??
    db.insert(t.place).values({ name }).returning({ id: t.place.id }).get().id
  );
}

/** Deletes the file again when its item is gone by now. */
export async function attachImage(itemId: number, file: string) {
  const db = getDb();
  try {
    const last = db
      .select({ n: max(t.image.position) })
      .from(t.image)
      .where(eq(t.image.itemId, itemId))
      .get();
    db.insert(t.image)
      .values({ itemId, file, position: (last?.n ?? -1) + 1 })
      .run();
  } catch (e) {
    await deleteImageFiles([file]);
    throw e;
  }
}

/** Returns how many photos could not be saved. */
export async function savePhotos(
  itemId: number,
  form: FormData,
): Promise<number> {
  let failed = 0;
  for (const f of form.getAll('photos')) {
    if (!(f instanceof File) || f.size === 0) continue;
    try {
      await attachImage(itemId, await saveImage(await f.arrayBuffer()));
    } catch {
      failed++;
    }
  }
  return failed;
}

/** Adds to a value that is there already. Returns the number of values. */
export function insertParts(itemId: number, source: string, each: number) {
  const db = getDb();
  const category = db
    .select({ category: t.item.category })
    .from(t.item)
    .where(eq(t.item.id, itemId))
    .get()?.category;
  if (!category) return 0;
  const { kind } = findCategory(getCategories(), category);
  const parts = parsePartsText(source, kind, each);
  db.transaction((tx) => {
    const existing = tx
      .select()
      .from(t.part)
      .where(eq(t.part.itemId, itemId))
      .all();
    let position = Math.max(-1, ...existing.map((p) => p.position)) + 1;
    for (const p of parts) {
      const same = existing.find((e) => e.label === p.label);
      if (same) {
        tx.update(t.part)
          .set({ quantity: Math.min(MAX_QUANTITY, same.quantity + p.quantity) })
          .where(eq(t.part.id, same.id))
          .run();
      } else {
        tx.insert(t.part)
          .values({ itemId, ...p, position: position++ })
          .run();
      }
    }
  });
  return parts.length;
}
