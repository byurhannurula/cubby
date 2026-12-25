import type { CategoryId } from './categories';
import { MAX_QUANTITY } from './limits';
import {
  formatCapacitance,
  formatResistance,
  parseCapacitance,
  parseResistance,
  splitVoltage,
} from './values';

type PartInput = { label: string; quantity: number };

/** One spelling per value, so "10K" and "10kΩ" end up as the same part. */
function normalizeLabel(raw: string, category: CategoryId): string {
  const label = raw.trim().replace(/\s+/g, ' ');
  if (category === 'resistor') {
    const ohms = parseResistance(label);
    return ohms === null ? label : formatResistance(ohms);
  }
  if (category === 'capacitor') {
    const [value, volts] = splitVoltage(label);
    const pf = parseCapacitance(value);
    if (pf === null) return label;
    return [formatCapacitance(pf), volts].filter(Boolean).join(' ');
  }
  return label;
}

const COUNT =
  /^(.+?)(?:\s*[x×*]\s*(\d+)|\s*[:=]\s*(\d+)\s*(?:pcs?|pieces|бр\.?)?|\s+(\d+)\s*(?:pcs?|pieces|бр\.?))$/i;

/** Reads "10k x20, 22k: 15" or one value per line. */
export function parsePartsText(
  text: string,
  category: CategoryId,
  defaultQuantity: number,
): PartInput[] {
  const byLabel = new Map<string, number>();
  for (const raw of text.split(/[\n,;\t]+/)) {
    const token = raw.trim();
    if (!token) continue;
    const m = COUNT.exec(token);
    const label = normalizeLabel(m ? m[1] : token, category);
    const quantity = m ? Number(m[2] ?? m[3] ?? m[4]) : defaultQuantity;
    byLabel.set(
      label,
      Math.min(MAX_QUANTITY, (byLabel.get(label) ?? 0) + quantity),
    );
  }
  return [...byLabel].map(([label, quantity]) => ({ label, quantity }));
}

type Preset = {
  id: string;
  category: CategoryId;
  name: string;
  each: number;
  text: string;
};

/** Common AliExpress assortments. Sellers differ, so the text is editable. */
export const PRESETS: Preset[] = [
  {
    id: 'resistor-30',
    category: 'resistor',
    name: '600 pcs, 30 values',
    each: 20,
    text: '10, 22, 47, 100, 150, 200, 220, 270, 330, 470, 510, 680, 1k, 2k, 2.2k, 3.3k, 4.7k, 5.1k, 6.8k, 10k, 20k, 47k, 51k, 68k, 100k, 220k, 300k, 470k, 680k, 1M',
  },
  {
    id: 'capacitor-ceramic',
    category: 'capacitor',
    name: 'Ceramic, 10 values',
    each: 10,
    text: '22pF, 47pF, 100pF, 220pF, 470pF, 1nF, 4.7nF, 10nF, 47nF, 100nF',
  },
  {
    id: 'capacitor-electrolytic',
    category: 'capacitor',
    name: 'Electrolytic, 0.22 to 330 µF',
    each: 10,
    text: '0.22uF 50V, 0.47uF 50V, 1uF 50V, 2.2uF 50V, 3.3uF 50V, 4.7uF 50V, 10uF 25V, 22uF 25V, 47uF 25V, 100uF 16V, 220uF 16V, 330uF 16V',
  },
  {
    id: 'capacitor-ceramic-30',
    category: 'capacitor',
    name: 'Ceramic, 300 pcs, 30 values',
    each: 10,
    text: '2pF, 3pF, 5pF, 10pF, 15pF, 22pF, 30pF, 33pF, 47pF, 68pF, 75pF, 82pF, 100pF, 150pF, 220pF, 330pF, 470pF, 680pF, 1nF, 1.5nF, 2.2nF, 3.3nF, 4.7nF, 6.8nF, 10nF, 15nF, 33nF, 47nF, 68nF, 100nF',
  },
  {
    // Sellers print other voltages for the same set, so none are given here.
    id: 'capacitor-electrolytic-470',
    category: 'capacitor',
    name: 'Electrolytic, 0.22 to 470 µF',
    each: 10,
    text: '0.22uF, 0.47uF, 1uF, 2.2uF, 4.7uF, 10uF, 22uF, 33uF, 47uF, 100uF, 220uF, 470uF',
  },
  {
    id: 'capacitor-smd-30',
    category: 'capacitor',
    name: 'SMD, 1200 pcs, 30 values',
    each: 40,
    text: '1pF, 1.2pF, 1.5pF, 2.2pF, 3.9pF, 4.7pF, 8.2pF, 10pF, 12pF, 15pF, 18pF, 22pF, 27pF, 30pF, 33pF, 47pF, 100pF, 150pF, 220pF, 390pF, 1nF, 4.7nF, 10nF, 22nF, 33nF, 100nF, 1uF, 2.2uF, 4.7uF, 10uF',
  },
  {
    id: 'led-5',
    category: 'led',
    name: '5 colours',
    each: 20,
    text: 'White, Red, Yellow, Green, Blue',
  },
  {
    id: 'diode-100',
    category: 'diode',
    name: '100 pcs, 8 types',
    each: 10,
    text: '1N4148 x25, 1N4007 x25, 1N5819 x10, 1N5399 x10, FR107 x10, FR207 x10, 1N5408 x5, 1N5822 x5',
  },
  {
    id: 'transistor-10',
    category: 'transistor',
    name: 'TO-92, 10 types',
    each: 20,
    text: '2N2222, 2N3904, 2N3906, 2N5401, 2N5551, S8050, S8550, S9013, S9014, S9015',
  },
  {
    id: 'transistor-18',
    category: 'transistor',
    name: 'TO-92, 180 pcs, 18 types',
    each: 10,
    text: '2N2222, 2N3904, 2N3906, 2N5401, 2N5551, S8050, S8550, S9012, S9013, S9014, S9015, S9018, A1015, C1815, A733, C945, A42, A92',
  },
];
