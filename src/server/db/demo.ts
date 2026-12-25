// Fills ./data-demo with sample items: pnpm dev:demo
import { count } from 'drizzle-orm';

import type { CategoryId } from '../../core/categories';
import { type Currency, levToEur } from '../../core/money';
import { parsePartsText, PRESETS } from '../../core/parts';
import { getDb, runMigrations } from './connection';
import * as t from './schema';

type Buy = [
  day: string,
  price: number,
  currency: Currency | 'BGN',
  store?: string,
];
type Demo = {
  name: string;
  category: CategoryId;
  place: string;
  slot?: string;
  quantity?: number;
  lowAt?: number;
  preset?: string;
  parts?: string;
  buys?: Buy[];
  serial?: string;
  warrantyUntil?: string;
  notes?: string;
};

const DEMO: Demo[] = [
  {
    name: 'Metal film resistor kit',
    category: 'resistor',
    place: 'Drawer cabinet',
    slot: 'A1',
    preset: 'resistor-30',
    lowAt: 3,
    buys: [
      ['2026-03-14', 299, 'EUR'],
      ['2023-11-11', 412, 'BGN'],
    ],
    notes: '1/4 W, 1 %.',
  },
  {
    name: 'Ceramic capacitor kit',
    category: 'capacitor',
    place: 'Drawer cabinet',
    slot: 'A2',
    preset: 'capacitor-ceramic',
    lowAt: 3,
    buys: [['2026-03-14', 189, 'EUR']],
  },
  {
    name: 'Electrolytic capacitor kit',
    category: 'capacitor',
    place: 'Drawer cabinet',
    slot: 'A3',
    preset: 'capacitor-electrolytic',
    lowAt: 2,
    buys: [['2025-08-02', 641, 'BGN']],
  },
  {
    name: '5 mm LED kit',
    category: 'led',
    place: 'Drawer cabinet',
    slot: 'B1',
    preset: 'led-5',
    buys: [['2024-05-19', 215, 'USD']],
  },
  {
    name: 'Diode kit',
    category: 'diode',
    place: 'Drawer cabinet',
    slot: 'B2',
    preset: 'diode-100',
    lowAt: 5,
    buys: [['2024-05-19', 178, 'USD']],
  },
  {
    name: 'TO-92 transistor kit',
    category: 'transistor',
    place: 'Drawer cabinet',
    slot: 'B3',
    preset: 'transistor-10',
    buys: [['2025-08-02', 588, 'BGN']],
  },
  {
    name: 'ESP32-C3 Super Mini',
    category: 'module',
    place: 'Drawer cabinet',
    slot: 'C1',
    quantity: 4,
    lowAt: 1,
    buys: [
      ['2026-09-03', 1016, 'EUR'],
      ['2025-02-20', 1184, 'BGN'],
    ],
    notes: 'Two run ESPHome already.',
  },
  {
    name: 'DHT22 temperature sensor',
    category: 'sensor',
    place: 'Drawer cabinet',
    slot: 'C2',
    quantity: 2,
    lowAt: 2,
    buys: [['2025-02-20', 890, 'BGN']],
  },
  {
    name: 'NE555 timer',
    category: 'ic',
    place: 'Drawer cabinet',
    slot: 'C3',
    quantity: 18,
    buys: [['2024-05-19', 96, 'USD']],
  },
  {
    name: 'JST-XH connector kit',
    category: 'connector',
    place: 'Workbench',
    parts: '2 pin x40, 3 pin x30, 4 pin x25, 5 pin x15',
    buys: [['2026-01-25', 455, 'EUR']],
  },
  {
    name: 'LM2596 buck converter',
    category: 'power',
    place: 'Drawer cabinet',
    slot: 'C4',
    quantity: 5,
    buys: [['2026-01-25', 372, 'EUR']],
  },
  {
    name: 'EliteDesk 800 G3 Mini',
    category: 'computer',
    place: 'Rack',
    quantity: 1,
    serial: 'SAMPLE-0001',
    buys: [['2024-10-08', 23900, 'BGN', 'OLX']],
    notes: 'Proxmox host.',
  },
  {
    name: '8-port gigabit switch',
    category: 'network',
    place: 'Rack',
    quantity: 1,
    warrantyUntil: '2027-11-30',
    buys: [['2025-11-30', 4290, 'BGN', 'eMAG']],
  },
  {
    name: '1 TB NVMe SSD',
    category: 'storage',
    place: 'Rack',
    quantity: 1,
    warrantyUntil: '2030-04-12',
    buys: [['2025-04-12', 12900, 'BGN', 'eMAG']],
  },
  {
    name: 'Cat6 patch cable, 0.5 m',
    category: 'cable',
    place: 'Cable box',
    quantity: 7,
    lowAt: 2,
    buys: [['2026-06-18', 640, 'EUR']],
  },
  {
    name: 'Pinecil soldering iron',
    category: 'tool',
    place: 'Workbench',
    quantity: 1,
    buys: [['2025-01-09', 2599, 'USD', 'Pine64']],
  },
  {
    name: 'PETG filament, black',
    category: 'printing',
    place: 'Printer shelf',
    quantity: 2,
    lowAt: 1,
    buys: [['2026-10-21', 2798, 'EUR', 'Bambu Lab']],
  },
];

runMigrations();
const db = getDb();
const [{ n }] = db.select({ n: count() }).from(t.item).all();
if (n === 0) {
  for (const d of DEMO) {
    db.insert(t.place).values({ name: d.place }).onConflictDoNothing().run();
    const place = db
      .select()
      .from(t.place)
      .all()
      .find((p) => p.name === d.place);
    const preset = PRESETS.find((p) => p.id === d.preset);
    const parts = parsePartsText(
      preset?.text ?? d.parts ?? '',
      d.category,
      preset?.each ?? 1,
    );
    const { id } = db
      .insert(t.item)
      .values({
        name: d.name,
        category: d.category,
        isKit: parts.length > 0,
        quantity: d.quantity ?? 1,
        lowAt: d.lowAt ?? null,
        placeId: place?.id,
        slot: d.slot ?? '',
        serial: d.serial ?? '',
        warrantyUntil: d.warrantyUntil ?? '',
        notes: d.notes ?? '',
      })
      .returning({ id: t.item.id })
      .get();
    parts.forEach((p, position) => {
      // Uneven use, so the demo shows part-used drawers.
      const used = (position * 7 + d.name.length) % 9;
      const quantity = Math.max(1, p.quantity - (used > 5 ? used * 2 : used));
      db.insert(t.part)
        .values({ itemId: id, label: p.label, quantity, position })
        .run();
    });
    for (const [boughtOn, paid, currency, store] of d.buys ?? [])
      db.insert(t.purchase)
        .values({
          itemId: id,
          boughtOn,
          priceCents: currency === 'BGN' ? levToEur(paid) : paid,
          currency: currency === 'BGN' ? 'EUR' : currency,
          store: store ?? 'AliExpress',
          title: d.name,
          quantity: 1,
        })
        .run();
  }
  console.warn(`Added ${DEMO.length} sample items.`);
}
