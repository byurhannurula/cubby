import { type Category, type CategoryId, guessCategory } from './categories';
import type { Detail } from './types';
import { parseCsv, parseDate, toCsv } from './csv';
import { LIMITS, MAX_QUANTITY } from './limits';
import {
  type Currency,
  isLev,
  levToEur,
  parseCurrency,
  parseMoney,
} from './money';
import { cleanProductUrl, shortTitle } from './shop';

export type ImportRow = {
  name: string;
  /** The shop's full title, when the file has one. */
  title: string;
  category: string;
  /** Set when the file names a category that does not exist yet. */
  newCategory: string;
  /** Decides the drawing and how values are read. */
  kind: CategoryId;
  details: Detail[];
  /** Kit contents as text, "10k x20, 22k x15". Empty for single items. */
  values: string;
  each: number;
  quantity: number;
  place: string;
  slot: string;
  serial: string;
  warrantyUntil: string;
  notes: string;
  boughtOn: string;
  priceCents: number | null;
  currency: Currency;
  orderNo: string;
  store: string;
  url: string;
  /** File names from the ZIP, or https links. */
  photos: string[];
};

// Checked in this order; the first pattern of a field wins over its later
// ones. Specific headers go first: "Product image url" is a photo.
const COLUMNS = {
  photos: [/image|photo|picture|thumb/],
  url: [/(product|item).*(url|link)/, /url|link/],
  orderNo: [/order.*(id|no|num|#)/, /^order$/],
  boughtOn: [/order.*date|date.*order|bought|purchased/, /^date$/, /date/],
  serial: [/serial/],
  currency: [/currency/],
  each: [/\beach\b|per value/],
  quantity: [/quantity|qty|count/],
  value: [/^value$/],
  values: [/^values$|contents/],
  category: [/category|^type$/],
  place: [/^place$|location/],
  slot: [/^slot$|drawer|^bin$/],
  warrantyUntil: [/warranty/],
  details: [/^details?$|^specs?$/],
  notes: [/note|comment|description/],
  name: [/^name$|^item$/],
  title: [/title/, /product|item name/],
  store: [/store|seller|shop/],
  price: [/^price$|item price|unit price/, /price|total|amount|cost|paid/],
} satisfies Record<string, RegExp[]>;

type Column = keyof typeof COLUMNS;

function findColumns(header: string[]) {
  const names = header.map((h) => h.trim().toLowerCase());
  const taken = new Set<number>();
  const at = {} as Record<Column, number>;
  for (const key of Object.keys(COLUMNS) as Column[]) {
    at[key] = -1;
    for (const re of COLUMNS[key]) {
      const i = names.findIndex((n, idx) => !taken.has(idx) && re.test(n));
      if (i < 0) continue;
      at[key] = i;
      taken.add(i);
      break;
    }
  }
  return { at, taken };
}

function readCategory(text: string, title: string, all: Category[]) {
  const s = text.toLowerCase();
  const found = all.find((c) => c.id === s || c.label.toLowerCase() === s);
  if (found) return { category: found.id, kind: found.kind, newCategory: '' };
  const kind = guessCategory(`${text} ${title}`);
  return { category: kind, kind, newCategory: text.slice(0, LIMITS.category) };
}

/** "Length: 2 m; Plugs: USB-C", as the items export writes it. */
function readDetails(text: string): Detail[] {
  return text
    .split(/[;\n]+/)
    .map((d) => {
      const at = d.indexOf(':');
      return at < 0
        ? { name: 'Detail', value: d.trim() }
        : { name: d.slice(0, at).trim(), value: d.slice(at + 1).trim() };
    })
    .filter((d) => d.name && d.value);
}

export const writeDetails = (details: Detail[]) =>
  details
    // Separators inside a detail would split the detail when the file is read again.
    .map(
      (d) => `${d.name.replace(/[;:]/g, ' ')}: ${d.value.replaceAll(';', ',')}`,
    )
    .join('; ');

const count = (text: string, fallback: number) => {
  const n = Number.parseInt(text, 10);
  return n >= 0 ? n : fallback;
};

type ReadResult = {
  rows: ImportRow[];
  /** Problems by line number of the file, for the person to correct. */
  problems: string[];
};

/** Only a name or a title is required; everything else may be missing. */
export function readImport(csv: string, categories: Category[]): ReadResult {
  const [header = [], ...body] = parseCsv(csv);
  const { at, taken } = findColumns(header);
  // A column nobody knows, such as Length, becomes a detail of the item.
  const extra = header
    .map((name, i) => ({ name: name.trim(), i }))
    .filter(
      ({ name, i }) =>
        // Our export adds this next to the price that was really paid.
        name && !taken.has(i) && name !== 'Price EUR',
    );
  if (at.name < 0 && at.title < 0)
    return {
      rows: [],
      problems: ['The first row needs a column called Name or Title.'],
    };

  const rows: ImportRow[] = [];
  const problems: string[] = [];
  body.forEach((cells, i) => {
    // Our own export puts ' before text that Excel would run as a formula.
    const get = (k: Column) =>
      (cells[at[k]] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
    const line = `Row ${i + 2}`;
    /** Long texts are cut and reported; one of them must not stop the file. */
    const fit = (text: string, field: keyof typeof LIMITS, label: string) => {
      if (text.length <= LIMITS[field]) return text;
      problems.push(`${line}: ${label} is cut to ${LIMITS[field]} characters.`);
      return text.slice(0, LIMITS[field]);
    };
    const title = get('title');
    const name = get('name') || shortTitle(title);
    if (!name) {
      problems.push(`${line} has no name and is left out.`);
      return;
    }
    const quantity = Math.min(MAX_QUANTITY, count(get('quantity'), 1));

    // One value per line, as in the items export: join them into one kit.
    // A comma here is a decimal comma; elsewhere it separates values.
    const value = get('value').replace(/(\d),(\d)/g, '$1.$2');
    const place = fit(get('place'), 'place', 'Place');
    const slot = fit(get('slot'), 'slot', 'Slot');
    const kit =
      value &&
      rows.find(
        (r) =>
          r.values && r.name === name && r.place === place && r.slot === slot,
      );
    if (kit) {
      kit.values += `\n${value} x${quantity}`;
      return;
    }

    const paid = parseMoney(get('price'));
    const priceCents =
      paid !== null && isLev(`${get('currency')} ${get('price')}`)
        ? levToEur(paid)
        : paid;
    if (priceCents === null && get('price'))
      problems.push(`${line}: "${get('price')}" is not a price.`);
    const boughtOn = parseDate(get('boughtOn')) ?? '';
    if (!boughtOn && get('boughtOn'))
      problems.push(`${line}: "${get('boughtOn')}" is not a date.`);

    rows.push({
      name: fit(name, 'name', 'Name'),
      title: (title || name).slice(0, LIMITS.title),
      ...readCategory(get('category'), `${name} ${title}`, categories),
      details: [
        ...readDetails(get('details')),
        ...extra.map(({ name: n, i: col }) => ({
          name: n,
          value: (cells[col] ?? '').trim(),
        })),
      ]
        .filter((d) => d.value)
        .map((d) => ({
          name: d.name.slice(0, LIMITS.detailName),
          value: fit(d.value, 'detailValue', d.name),
        })),
      values: value
        ? `${value} x${quantity}`
        : fit(get('values'), 'values', 'Values'),
      each: Math.min(MAX_QUANTITY, count(get('each'), 1)),
      quantity,
      place,
      slot,
      serial: fit(get('serial'), 'serial', 'Serial number'),
      warrantyUntil: parseDate(get('warrantyUntil')) ?? '',
      notes: fit(get('notes'), 'notes', 'Notes'),
      boughtOn,
      priceCents,
      currency:
        parseCurrency(get('currency')) ?? parseCurrency(get('price')) ?? 'EUR',
      orderNo: fit(get('orderNo'), 'orderNo', 'Order number'),
      store: fit(get('store'), 'store', 'Store'),
      url: cleanProductUrl(get('url')).slice(0, LIMITS.url),
      photos: get('photos')
        .split(/[;|\n]+/)
        .map((p) => p.trim().replace(/^\/\//, 'https://'))
        .filter(Boolean)
        .slice(0, 20),
    });
  });
  return { rows, problems };
}

/** For photos without a CSV: one item each, named after the file. */
export function rowFromPhoto(file: string): ImportRow {
  const name =
    baseName(file)
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim() || 'Photo';
  return {
    name: name.charAt(0).toUpperCase() + name.slice(1),
    title: '',
    category: guessCategory(name),
    kind: guessCategory(name),
    newCategory: '',
    details: [],
    values: '',
    each: 1,
    quantity: 1,
    place: '',
    slot: '',
    serial: '',
    warrantyUntil: '',
    notes: '',
    boughtOn: '',
    priceCents: null,
    currency: 'EUR',
    orderNo: '',
    store: '',
    url: '',
    photos: [file],
  };
}

const baseName = (path: string) => path.split(/[\\/]/).at(-1) ?? path;

/** Photos match by file name only, so folders in the ZIP do not matter. */
export const photoKey = (path: string) =>
  baseName(path).normalize('NFC').toLowerCase();

export const isRemote = (photo: string) => /^https:/i.test(photo);

export const templateCsv = () =>
  toCsv([
    [
      'Name',
      'Category',
      'Values',
      'Pieces each',
      'Quantity',
      'Place',
      'Slot',
      'Price',
      'Currency',
      'Bought on',
      'Store',
      'Order number',
      'Link',
      'Shop title',
      'Photos',
      'Details',
      'Notes',
    ],
    [
      'Example: resistor kit',
      'Resistors',
      '10, 100, 1k, 4.7k x15, 10k',
      20,
      1,
      'Drawer cabinet',
      'A1',
      '2.99',
      'EUR',
      '2024-11-11',
      'AliExpress',
      '',
      '',
      '600pcs 30 Values 1/4W Metal Film Resistor Assorted Kit',
      'resistor-kit.jpg; resistor-kit-back.jpg',
      'Power: 1/4 W; Tolerance: 1 %',
      '',
    ],
    [
      'Example: ESP32 board',
      'Boards',
      '',
      '',
      3,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'esp32.jpg',
      '',
      'Only the name is required.',
    ],
  ]);
