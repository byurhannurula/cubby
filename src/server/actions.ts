'use server';

import { eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

import {
  CATEGORY_IDS,
  DEFAULT_GROUP,
  guessCategory,
  ownId,
} from '@/core/categories';
import { LIMITS, MAX_QUANTITY } from '@/core/limits';
import { CURRENCIES, parseMoney } from '@/core/money';
import type { Settings } from '@/core/settings';
import { cleanProductUrl, shortTitle } from '@/core/shop';
import { asChecked, isUnchecked } from '@/core/types';
import { type Bands, toBands } from '@/core/values';

import { getDb } from './db/connection';
import * as t from './db/schema';
import { deleteImageFiles, saveRemoteImage } from './images';
import { readListing } from './listing';
import { getCategories, getSettings } from './queries';
import { SettingsFields } from './settings-fields';
import {
  attachImage,
  day,
  Details,
  fail,
  firstIssue,
  Id,
  insertParts,
  placeIdFor,
  Quantity,
  refresh,
  type Result,
  savePhotos,
  text,
} from './writes';

const money = z
  .string()
  .default('')
  .refine(
    (v) => !v.trim() || parseMoney(v) !== null,
    'Enter the price as a number, for example 3.49.',
  )
  .transform(parseMoney);

const ItemFields = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the item a name.')
    .max(LIMITS.name, 'The name is too long.'),
  category: z
    .string()
    .refine(
      (id) => getCategories().some((c) => c.id === id),
      'Choose a category.',
    ),
  lowAt: z
    .string()
    .default('')
    .transform((s) => (s.trim() ? Number(s) : null))
    .pipe(Quantity.nullable()),
  place: text(LIMITS.place),
  slot: text(LIMITS.slot),
  serial: text(LIMITS.serial),
  warrantyUntil: day,
});

const Notes = text(LIMITS.notes);

const PurchaseFields = z.object({
  boughtOn: day,
  store: text(LIMITS.store),
  orderNo: text(LIMITS.orderNo),
  url: z.string().default('').transform(cleanProductUrl),
  title: text(LIMITS.title),
  quantity: z.coerce.number().pipe(Quantity.min(1)).default(1),
  price: money,
  currency: z.enum(CURRENCIES),
});

function detailsFrom(form: FormData) {
  const values = form.getAll('detailValue').map(String);
  return Details.safeParse(
    form
      .getAll('detailName')
      .map((name, i) => ({ name: String(name), value: values[i] ?? '' })),
  );
}

export async function lookupListing(link: string) {
  try {
    const found = await readListing(link);
    if (!found) return null;
    return {
      ...found,
      name: shortTitle(found.title),
      category: guessCategory(found.title),
    };
  } catch {
    return null;
  }
}

/** The warning names what is missing although the item was saved. */
export async function createItem(
  form: FormData,
): Promise<Result<{ id: number; warning?: string }>> {
  const raw = Object.fromEntries(form);
  const fields = ItemFields.extend({ notes: Notes }).safeParse(raw);
  if (!fields.success) return fail(firstIssue(fields.error));
  const details = detailsFrom(form);
  if (!details.success) return fail(firstIssue(details.error));

  // A link without a price is still worth keeping.
  const hasPurchase = ['price', 'url', 'orderNo'].some((k) =>
    String(form.get(k) ?? '').trim(),
  );
  const bought = PurchaseFields.safeParse({
    ...raw,
    quantity: raw.purchaseQuantity || 1,
  });
  if (hasPurchase && !bought.success) return fail(firstIssue(bought.error));

  const isKit = form.get('isKit') === 'yes';
  const quantity = Quantity.safeParse(Number(form.get('quantity') || 1));
  const each = Quantity.safeParse(Number(form.get('each') || 1));
  if (!quantity.success || !each.success)
    return fail('Enter the quantity as a whole number.');

  const { place, ...item } = fields.data;
  const db = getDb();
  const id = db.transaction(() => {
    const created = db
      .insert(t.item)
      .values({
        ...item,
        details: details.data,
        bands: toBands(form.get('bands')),
        isKit,
        quantity: quantity.data,
        placeId: placeIdFor(place),
      })
      .returning({ id: t.item.id })
      .get().id;
    if (isKit) insertParts(created, String(form.get('parts') ?? ''), each.data);
    if (hasPurchase && bought.success) {
      const { price, ...rest } = bought.data;
      db.insert(t.purchase)
        .values({ ...rest, priceCents: price, itemId: created })
        .run();
    }
    return created;
  });

  const remote = String(form.get('remoteImage') ?? '');
  const file = remote && (await saveRemoteImage(remote));
  if (file) await attachImage(id, file);
  refresh();
  return remote && !file
    ? { ok: true, id, warning: 'The shop photo could not be downloaded.' }
    : { ok: true, id };
}

export async function updateItem(id: number, form: FormData): Promise<Result> {
  const fields = ItemFields.safeParse(Object.fromEntries(form));
  if (!fields.success) return fail(firstIssue(fields.error));
  const details = detailsFrom(form);
  if (!details.success) return fail(firstIssue(details.error));
  const { place, slot, ...item } = fields.data;
  // The form leaves both out while places are switched off.
  const where = form.has('place') ? { placeId: placeIdFor(place), slot } : {};
  getDb()
    .update(t.item)
    .set({
      ...item,
      details: details.data,
      ...where,
    })
    .where(eq(t.item.id, Id.parse(id)))
    .run();
  refresh();
  return { ok: true };
}

/** Notes save by themselves in the open item, so the edit form has none. */
export async function saveNotes(id: number, notes: string) {
  getDb()
    .update(t.item)
    .set({ notes: Notes.parse(notes) })
    .where(eq(t.item.id, Id.parse(id)))
    .run();
  refresh();
}

export async function deleteItems(ids: number[]) {
  const list = z.array(Id).max(5000).parse(ids);
  const db = getDb();
  const files = db
    .select()
    .from(t.image)
    .where(inArray(t.image.itemId, list))
    .all();
  db.delete(t.item).where(inArray(t.item.id, list)).run();
  await deleteImageFiles(files.map((f) => f.file));
  refresh();
}

/** A person set or confirmed the count, so the import warning goes away. */
function markChecked(itemId: number) {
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

export async function confirmCount(id: number) {
  markChecked(Id.parse(id));
  refresh();
}

/**
 * The buttons send a step and only a typed number replaces the count, so a
 * page that was open for hours cannot undo a change from the phone.
 */
export type QuantityChange = { by: number } | { to: number };

const Change = z.union([
  z.object({ by: z.int().min(-MAX_QUANTITY).max(MAX_QUANTITY) }),
  z.object({ to: Quantity }),
]);

function nextQuantity(change: QuantityChange) {
  const c = Change.parse(change);
  return 'to' in c
    ? c.to
    : sql<number>`max(0, min(${MAX_QUANTITY}, quantity + ${c.by}))`;
}

export async function changeItemQuantity(id: number, change: QuantityChange) {
  getDb()
    .update(t.item)
    .set({ quantity: nextQuantity(change) })
    .where(eq(t.item.id, Id.parse(id)))
    .run();
  markChecked(id);
  refresh();
}

export async function changePartQuantity(id: number, change: QuantityChange) {
  getDb()
    .update(t.part)
    .set({ quantity: nextQuantity(change) })
    .where(eq(t.part.id, Id.parse(id)))
    .run();
  refresh();
}

export async function addParts(
  itemId: number,
  source: string,
  each: number,
): Promise<Result> {
  const count = Quantity.safeParse(each);
  if (!count.success) return fail('Enter the quantity as a whole number.');
  if (!insertParts(Id.parse(itemId), source, count.data))
    return fail('Type at least one value.');
  getDb()
    .update(t.item)
    .set({ isKit: true })
    .where(eq(t.item.id, itemId))
    .run();
  refresh();
  return { ok: true };
}

export async function setBands(id: number, bands: Bands) {
  getDb()
    .update(t.item)
    .set({ bands: toBands(bands) })
    .where(eq(t.item.id, Id.parse(id)))
    .run();
  refresh();
}

export async function saveSettings(changes: Partial<Settings>) {
  const data = { ...getSettings(), ...SettingsFields.partial().parse(changes) };
  getDb()
    .insert(t.settings)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: t.settings.id, set: { data } })
    .run();
  refresh();
}

export async function deletePart(id: number) {
  getDb()
    .delete(t.part)
    .where(eq(t.part.id, Id.parse(id)))
    .run();
  refresh();
}

export async function addPhotos(
  itemId: number,
  form: FormData,
): Promise<Result> {
  const failed = await savePhotos(Id.parse(itemId), form);
  refresh();
  return failed
    ? fail('A photo could not be read. Use JPEG, PNG or WebP.')
    : { ok: true };
}

export async function deletePhoto(itemId: number, file: string) {
  const db = getDb();
  const row = db
    .select()
    .from(t.image)
    .where(eq(t.image.file, z.string().parse(file)))
    .get();
  if (row?.itemId !== itemId) return;
  db.delete(t.image).where(eq(t.image.id, row.id)).run();
  await deleteImageFiles([row.file]);
  refresh();
}

export async function savePurchase(
  itemId: number,
  purchaseId: number | null,
  form: FormData,
): Promise<Result> {
  const parsed = PurchaseFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { price, ...rest } = parsed.data;
  const values = { ...rest, priceCents: price };
  const db = getDb();
  if (purchaseId) {
    db.update(t.purchase)
      .set(values)
      .where(eq(t.purchase.id, Id.parse(purchaseId)))
      .run();
  } else {
    db.insert(t.purchase)
      .values({ ...values, itemId: Id.parse(itemId) })
      .run();
  }
  refresh();
  return { ok: true };
}

export async function deletePurchase(id: number) {
  getDb()
    .delete(t.purchase)
    .where(eq(t.purchase.id, Id.parse(id)))
    .run();
  refresh();
}

export async function savePlace(
  id: number | null,
  form: FormData,
): Promise<Result> {
  const parsed = z
    .object({
      name: z.string().trim().min(1, 'Give the place a name.').max(80),
      notes: text(500),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const db = getDb();
  const clash = db
    .select()
    .from(t.place)
    .all()
    .some(
      (p) =>
        p.id !== id && p.name.toLowerCase() === parsed.data.name.toLowerCase(),
    );
  if (clash) return fail(`"${parsed.data.name}" exists already.`);
  if (id)
    db.update(t.place)
      .set(parsed.data)
      .where(eq(t.place.id, Id.parse(id)))
      .run();
  else db.insert(t.place).values(parsed.data).run();
  refresh();
  return { ok: true };
}

export async function deletePlace(id: number) {
  getDb()
    .delete(t.place)
    .where(eq(t.place.id, Id.parse(id)))
    .run();
  refresh();
}

const CategoryFields = z.object({
  label: z.string().trim().min(1, 'Give the category a name.').max(60),
  group: z.string().trim().max(60).default(''),
  kind: z.enum(CATEGORY_IDS),
});

/** Returns the new id, so a form can select the category at once. */
export async function saveCategory(
  id: number | null,
  form: FormData,
): Promise<Result<{ category: string }>> {
  const parsed = CategoryFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const values = {
    ...parsed.data,
    group: parsed.data.group || DEFAULT_GROUP,
  };
  const clash = getCategories().some(
    (c) =>
      c.label.toLowerCase() === values.label.toLowerCase() &&
      c.id !== ownId(id ?? 0),
  );
  if (clash) return fail(`"${values.label}" exists already.`);
  const db = getDb();
  const saved = id
    ? db
        .update(t.category)
        .set(values)
        .where(eq(t.category.id, Id.parse(id)))
        .returning()
        .get()
    : db.insert(t.category).values(values).returning().get();
  refresh();
  return { ok: true, category: ownId(saved.id) };
}

export async function deleteCategory(id: number) {
  const db = getDb();
  db.transaction((tx) => {
    tx.update(t.item)
      .set({ category: 'other' })
      .where(eq(t.item.category, ownId(Id.parse(id))))
      .run();
    tx.delete(t.category).where(eq(t.category.id, id)).run();
  });
  refresh();
}
