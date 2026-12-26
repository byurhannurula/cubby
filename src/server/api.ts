import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { LIMITS } from '@/core/limits';
import { type FullItem, isLow, piecesIn } from '@/core/types';

import { backupBeforeApi } from './db/backup';
import { getDb } from './db/connection';
import * as t from './db/schema';
import { getItems } from './queries';
import {
  day,
  Details,
  firstIssue,
  insertParts,
  ItemCategory,
  ItemName,
  markChecked,
  nextQuantity,
  placeIdFor,
  Quantity,
  QuantityChange,
  refresh,
  text,
} from './writes';

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const hash = (s: string) => createHash('sha256').update(s).digest();

/** Reading is open, like the pages. Writing needs the token. */
function checkToken(request: Request) {
  const token = process.env.CUBBY_API_TOKEN;
  if (!token)
    throw new ApiError(403, 'Writing is off. Set CUBBY_API_TOKEN to allow it.');
  const sent = request.headers.get('authorization') ?? '';
  if (!timingSafeEqual(hash(sent), hash(`Bearer ${token}`)))
    throw new ApiError(401, 'The token is missing or wrong.');
}

export async function respond(work: () => unknown) {
  try {
    return Response.json(await work(), {
      headers: { 'cache-control': 'no-store' },
    });
  } catch (e) {
    if (e instanceof ApiError)
      return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof z.ZodError) {
      const field = e.issues[0]?.path.join('.');
      const error = [field, firstIssue(e)].filter(Boolean).join(': ');
      return Response.json({ error }, { status: 400 });
    }
    console.error('API request failed', e);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}

/** Checks the token and the input before the database is touched. */
export async function readWrite<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  checkToken(request);
  const body: unknown = await request.json().catch(() => {
    throw new ApiError(400, 'The body is not JSON.');
  });
  const input = schema.parse(body);
  await backupBeforeApi();
  return input;
}

export const idFrom = (raw: string) => {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError(404, 'Not found');
  return id;
};

// unwrap() drops the '' defaults: a field that was not sent must stay as it is.
export const ItemPatch = z
  .strictObject({
    name: ItemName,
    category: ItemCategory,
    quantity: QuantityChange,
    lowAt: Quantity.nullable(),
    notes: text(LIMITS.notes).unwrap(),
    details: Details,
    serial: text(LIMITS.serial).unwrap(),
    warrantyUntil: day.unwrap(),
    place: text(LIMITS.place).unwrap(),
    slot: text(LIMITS.slot).unwrap(),
    /** The full list, such as "10pF x10, 22pF x8". Empty: no longer a kit. */
    parts: z.string().max(LIMITS.values),
  })
  .partial();
type ItemPatch = z.output<typeof ItemPatch>;

export const NewItem = ItemPatch.required({ name: true, category: true });

export const PartPatch = z.strictObject({ quantity: QuantityChange });

export const listItem = (i: FullItem) => ({
  id: i.id,
  name: i.name,
  category: i.category,
  isKit: i.isKit,
  pieces: piecesIn(i),
  low: isLow(i),
});

export function getItem(id: number) {
  const found = getItems().find((i) => i.id === id);
  if (!found) throw new ApiError(404, 'Not found');
  const { placeId: _, placeName, quantity: __, parts, images, ...rest } = found;
  return {
    ...rest,
    pieces: piecesIn(found),
    low: isLow(found),
    place: placeName,
    parts: parts.map(({ id: partId, label, quantity }) => ({
      id: partId,
      label,
      quantity,
    })),
    images: images.map((file) => `/images/${file}`),
  };
}

function applyPatch(id: number, patch: ItemPatch) {
  const { quantity, place, parts, ...fields } = patch;
  const db = getDb();
  const set = {
    ...fields,
    ...(place !== undefined && { placeId: placeIdFor(place) }),
    ...(parts !== undefined && { isKit: parts.trim() !== '' }),
  };
  if (Object.keys(set).length > 0)
    db.update(t.item).set(set).where(eq(t.item.id, id)).run();
  if (parts !== undefined) {
    db.delete(t.part).where(eq(t.part.itemId, id)).run();
    if (parts.trim() && !insertParts(id, parts, 1))
      throw new ApiError(400, 'parts: No value could be read.');
  }
  if (quantity) {
    const isKit = db
      .select({ isKit: t.item.isKit })
      .from(t.item)
      .where(eq(t.item.id, id))
      .get()?.isKit;
    if (isKit)
      throw new ApiError(400, 'quantity: This is a kit. Change its parts.');
    db.update(t.item)
      .set({ quantity: nextQuantity(quantity) })
      .where(eq(t.item.id, id))
      .run();
    markChecked(id);
  }
}

export function patchItem(id: number, patch: ItemPatch) {
  getItem(id);
  // One transaction: a refused field leaves the item as it was.
  getDb().transaction(() => applyPatch(id, patch));
  refresh();
  return getItem(id);
}

export function addItem({ name, category, ...rest }: z.output<typeof NewItem>) {
  const db = getDb();
  const id = db.transaction(() => {
    const created = db
      .insert(t.item)
      .values({ name, category })
      .returning({ id: t.item.id })
      .get().id;
    applyPatch(created, rest);
    return created;
  });
  refresh();
  return getItem(id);
}

export function patchPart(
  id: number,
  { quantity }: z.output<typeof PartPatch>,
) {
  const row = getDb()
    .update(t.part)
    .set({ quantity: nextQuantity(quantity) })
    .where(eq(t.part.id, id))
    .returning()
    .get();
  if (!row) throw new ApiError(404, 'Not found');
  refresh();
  return row;
}
