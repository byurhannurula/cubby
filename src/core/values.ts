/** Resistor and capacitor values: parsing, printing, and markings. */

const RESISTOR_UNITS: Record<string, number> = {
  '': 1,
  r: 1,
  ω: 1,
  ohm: 1,
  ohms: 1,
  k: 1e3,
  m: 1e6,
};

/** "10k", "4k7", "4.7 kΩ", "2R2", "220" to ohms. */
export function parseResistance(input: string): number | null {
  const s = input
    .trim()
    .replace(/\u2126/g, 'Ω')
    .replace(/,/g, '.')
    .toLowerCase()
    .replace(/\s+/g, '');
  const infix = /^(\d+)([rkm])(\d+)$/.exec(s);
  if (infix) {
    return round(Number(`${infix[1]}.${infix[3]}`) * RESISTOR_UNITS[infix[2]]);
  }
  const plain = /^(\d*\.?\d+)([rkm]?)(ω|ohms?)?$/.exec(s);
  if (!plain) return null;
  return round(Number(plain[1]) * RESISTOR_UNITS[plain[2]]);
}

export function formatResistance(ohms: number): string {
  if (ohms >= 1e6) return `${round(ohms / 1e6)} MΩ`;
  if (ohms >= 1e3) return `${round(ohms / 1e3)} kΩ`;
  return `${round(ohms)} Ω`;
}

const BAND_COLORS = [
  { name: 'black', hex: '#1d1d1f' },
  { name: 'brown', hex: '#7b4423' },
  { name: 'red', hex: '#d02b27' },
  { name: 'orange', hex: '#ee7d1a' },
  { name: 'yellow', hex: '#f3cf1f' },
  { name: 'green', hex: '#2c8a45' },
  { name: 'blue', hex: '#2459c4' },
  { name: 'violet', hex: '#7d3fa3' },
  { name: 'grey', hex: '#84888c' },
  { name: 'white', hex: '#f7f7f4' },
] as const;

const GOLD = { name: 'gold', hex: '#b98a2f' } as const;
const SILVER = { name: 'silver', hex: '#c3c8cc' } as const;

export type Band = { name: string; hex: string };

/** Blue 1 % metal film has five bands, beige 5 % carbon film has four. */
export type Bands = typeof SMD | 4 | 5;

/** SMD chips have no colour bands. */
export const SMD = 0;

export const toBands = (n: unknown): Bands =>
  Number(n) === 4 ? 4 : n !== null && n !== '' && Number(n) === SMD ? SMD : 5;

/**
 * Digits, multiplier, tolerance. Null when the value has more digits than
 * the bands can show: 4.99 kΩ needs five.
 */
export function resistorBands(ohms: number, bands: Bands = 5): Band[] | null {
  if (!(ohms > 0) || bands === SMD) return null;
  const count = bands - 2;
  const limit = 10 ** count;
  let exp = Math.floor(Math.log10(ohms)) - (count - 1);
  let digits = Math.round(ohms / 10 ** exp);
  if (digits === limit) {
    digits = limit / 10;
    exp += 1;
  }
  if (exp < -2 || exp > 9) return null;
  if (Math.abs(digits * 10 ** exp - ohms) > ohms * 1e-6) return null;
  const multiplier = exp === -1 ? GOLD : exp === -2 ? SILVER : BAND_COLORS[exp];
  return [
    ...String(digits)
      .split('')
      .map((d) => BAND_COLORS[Number(d)]),
    multiplier,
    bands === 5 ? BAND_COLORS[1] : GOLD,
  ];
}

const FARAD_UNITS: Record<string, number> = {
  p: 1,
  n: 1e3,
  u: 1e6,
  m: 1e9,
};

/** "100nF", "0.1uF", "4n7", or a printed code such as "104", to picofarads. */
export function parseCapacitance(input: string): number | null {
  const s = input
    .trim()
    .replace(/,/g, '.')
    .toLowerCase()
    .replace(/[µμ]/g, 'u')
    .replace(/\s+/g, '');
  const infix = /^(\d+)([pnu])(\d+)f?$/.exec(s);
  if (infix) {
    return round(Number(`${infix[1]}.${infix[3]}`) * FARAD_UNITS[infix[2]]);
  }
  const plain = /^(\d*\.?\d+)([pnum])f?$/.exec(s);
  if (plain) return round(Number(plain[1]) * FARAD_UNITS[plain[2]]);
  const code = /^([1-9]\d)([0-7])$/.exec(s);
  if (code) return Number(code[1]) * 10 ** Number(code[2]);
  return null;
}

export function formatCapacitance(pf: number): string {
  if (pf >= 1e5 && pf < 1e6) return `${round(pf / 1e3)} nF`;
  if (pf >= 1e6) return `${round(pf / 1e6)} µF`;
  if (pf >= 1e3) return `${round(pf / 1e3)} nF`;
  return `${round(pf)} pF`;
}

/** The number printed on a ceramic disc: 100 nF reads "104". */
export function capacitorCode(pf: number): string {
  if (pf < 100) return String(round(pf));
  const exp = Math.floor(Math.log10(pf)) - 1;
  return `${Math.round(pf / 10 ** exp)}${exp}`;
}

/** Splits "100 µF 16V" into the value and its voltage. */
export function splitVoltage(label: string): [value: string, volts: string] {
  const m = /^(.*?)\s*[/,]?\s*(\d+(?:\.\d+)?)\s*v$/i.exec(label.trim());
  return m ? [m[1], `${m[2]} V`] : [label.trim(), ''];
}

export function capacitanceOf(label: string): number | null {
  return parseCapacitance(splitVoltage(label)[0]);
}

const LED_COLORS: [RegExp, string][] = [
  [/warm/i, '#ffd58a'],
  [/white|бял/i, '#eef3f5'],
  [/red|черв/i, '#e5372f'],
  [/yellow|жълт/i, '#f6cb21'],
  [/green|зелен/i, '#2fae57'],
  [/blue|син/i, '#2f6fe4'],
  [/orange|amber|оранж/i, '#f28a1d'],
  [/uv|purple|violet|лилав/i, '#8b48c9'],
  [/pink|розов/i, '#ee7fb3'],
];

export const ledColor = (label: string): string | undefined =>
  LED_COLORS.find(([re]) => re.test(label))?.[1];

function round(n: number) {
  return Number(n.toPrecision(10));
}
