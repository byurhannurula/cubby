import { usdPerEur } from './fx';

export const CURRENCIES = ['EUR', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Old lev prices are stored in euro, at the fixed changeover rate. */
export const levToEur = (cents: number) => Math.round(cents / 1.95583);

export function formatMoney(cents: number, currency: Currency): string {
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).format(cents / 100);
}

export const formatPrice = (cents: number | null, currency: Currency) =>
  cents === null ? 'No price' : formatMoney(cents, currency);

/** Per-piece prices of kits are often below one cent. */
export function formatEach(
  cents: number,
  pieces: number,
  currency: Currency,
): string {
  const each = cents / pieces;
  if (each >= 10) return formatMoney(Math.round(each), currency);
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(each / 100);
}

/** "8.35", "8,35", "€ 1.234,50", "5,20 лв." to cents. */
export function parseMoney(input: string): number | null {
  // The first number only: "3.49 x 2" is a price and a count.
  const found = /(-?)\s*(\d[\d.,\s]*)/.exec(input);
  if (!found || found[1]) return null;
  const s = found[2].replace(/\s/g, '').replace(/[.,]+$/, '');
  const dot = s.lastIndexOf('.');
  const comma = s.lastIndexOf(',');
  const at = Math.max(dot, comma);
  const decimals = s.length - at - 1;
  const groupsThousands =
    decimals === 3 && !(dot >= 0 && comma >= 0) && s.slice(0, at) !== '0';
  const isDecimal = at >= 0 && !groupsThousands;
  const whole = (isDecimal ? s.slice(0, at) : s).replace(/[.,]/g, '');
  const cents = Math.round(
    Number(`${whole}.${isDecimal ? s.slice(at + 1) : '0'}`) * 100,
  );
  return Number.isSafeInteger(cents) ? cents : null;
}

export const isLev = (input: string) => /лв|bgn/i.test(input);

export function parseCurrency(input: string): Currency | null {
  if (/€|eur/i.test(input)) return 'EUR';
  if (/\$|usd/i.test(input)) return 'USD';
  return null;
}

type Paid = {
  priceCents: number | null;
  currency: Currency;
  boughtOn: string;
};

/** Dollars at the average rate of the month they were spent. */
export function inEur(p: Paid): number | null {
  if (p.priceCents === null || p.currency === 'EUR') return p.priceCents;
  return Math.round(p.priceCents / usdPerEur(p.boughtOn));
}

export const sumEur = (rows: Paid[]) =>
  rows.reduce((sum, p) => sum + (inEur(p) ?? 0), 0);
