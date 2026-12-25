import type { CategoryId } from './categories';
import { type Currency, inEur } from './money';
import type { Bands } from './values';

export type Part = {
  id: number;
  itemId: number;
  label: string;
  quantity: number;
  position: number;
};

export type Purchase = {
  id: number;
  itemId: number;
  boughtOn: string;
  store: string;
  orderNo: string;
  url: string;
  title: string;
  quantity: number;
  priceCents: number | null;
  currency: Currency;
};

/** A free fact, such as Length: 2 m or IP address: 10.0.0.9. */
export type Detail = { name: string; value: string };

export type Item = {
  id: number;
  name: string;
  category: string;
  details: Detail[];
  isKit: boolean;
  /** Bands on the resistors of this item. */
  bands: Bands;
  quantity: number;
  lowAt: number | null;
  placeId: number | null;
  slot: string;
  notes: string;
  serial: string;
  warrantyUntil: string;
  createdAt: string;
};

export type Place = { id: number; name: string; notes: string };

export type FullItem = Item & {
  placeName: string;
  categoryLabel: string;
  kind: CategoryId;
  parts: Part[];
  images: string[];
  purchases: Purchase[];
};

export const piecesIn = (i: Pick<FullItem, 'isKit' | 'parts' | 'quantity'>) =>
  i.isKit ? i.parts.reduce((n, p) => n + p.quantity, 0) : i.quantity;

export const isPartLow = (
  i: Pick<FullItem, 'lowAt'>,
  p: Pick<Part, 'quantity'>,
) => i.lowAt !== null && p.quantity <= i.lowAt;

export const isLow = (
  i: Pick<FullItem, 'isKit' | 'parts' | 'quantity' | 'lowAt'>,
) => {
  const { lowAt } = i;
  if (lowAt === null) return false;
  return i.isKit ? i.parts.some((p) => isPartLow(i, p)) : i.quantity <= lowAt;
};

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

/** Assortments hold values of one thing; mixed kits hold parts. */
export const entryCount = (kind: CategoryId, n: number) =>
  plural(n, kind === 'kit' ? 'part' : 'value');

const UNCHECKED = 'As bought';

/** Imported orders say how many were bought, not how many are left. */
export const isUnchecked = (i: Pick<Item, 'details'>) =>
  i.details.some((d) => d.name === 'Count' && d.value.startsWith(UNCHECKED));

export const asChecked = (details: Detail[]) =>
  details.filter((d) => !isUnchecked({ details: [d] }));

/** The newest purchase with a price, and any link to buy it again. */
export const lastPaid = (i: Pick<FullItem, 'purchases'>) =>
  i.purchases.find((p) => p.priceCents !== null);

/** In euro cents; null when no price is known. */
export function lastPaidEur(i: Pick<FullItem, 'purchases'>): number | null {
  const p = lastPaid(i);
  return p ? inEur(p) : null;
}

export const buyLink = (i: Pick<FullItem, 'purchases'>) =>
  i.purchases.find((p) => p.url)?.url;
