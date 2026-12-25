/** Longest text per field. The import and the server check the same ones. */
export const LIMITS = {
  name: 200,
  title: 500,
  category: 60,
  detailName: 60,
  detailValue: 500,
  values: 5000,
  place: 80,
  slot: 20,
  serial: 120,
  notes: 5000,
  orderNo: 60,
  store: 120,
  url: 1000,
} as const;

export const MAX_QUANTITY = 1_000_000;
