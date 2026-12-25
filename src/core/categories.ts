import {
  type Bands,
  capacitanceOf,
  ledColor,
  parseResistance,
  SMD,
} from './values';

export const CATEGORIES = [
  { id: 'resistor', label: 'Resistors', group: 'Components' },
  { id: 'capacitor', label: 'Capacitors', group: 'Components' },
  { id: 'diode', label: 'Diodes', group: 'Components' },
  { id: 'led', label: 'LEDs', group: 'Components' },
  { id: 'transistor', label: 'Transistors', group: 'Components' },
  { id: 'ic', label: 'Chips', group: 'Components' },
  { id: 'module', label: 'Boards', group: 'Components' },
  { id: 'sensor', label: 'Sensors', group: 'Components' },
  { id: 'connector', label: 'Connectors', group: 'Components' },
  { id: 'power', label: 'Power', group: 'Components' },
  { id: 'kit', label: 'Mixed kits', group: 'Components' },
  { id: 'computer', label: 'Computers', group: 'Homelab' },
  { id: 'network', label: 'Network', group: 'Homelab' },
  { id: 'storage', label: 'Storage', group: 'Homelab' },
  { id: 'cable', label: 'Cables', group: 'Homelab' },
  { id: 'tool', label: 'Tools', group: 'Workshop' },
  { id: 'printing', label: '3D printing', group: 'Workshop' },
  { id: 'other', label: 'Other', group: 'Workshop' },
] as const;

/**
 * A built-in category. It also decides how an item is drawn and how its
 * values are read, so own categories borrow one of these as their kind.
 */
export type CategoryId = (typeof CATEGORIES)[number]['id'];

export type Category = {
  id: string;
  label: string;
  group: string;
  kind: CategoryId;
  own: boolean;
};

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [
  CategoryId,
  ...CategoryId[],
];

const BUILT_IN: Category[] = CATEGORIES.map((c) => ({
  ...c,
  kind: c.id,
  own: false,
}));

export type OwnCategory = Pick<Category, 'label' | 'group' | 'kind'> & {
  id: number;
};

/** Ids of own categories start with "own-", so they never meet a built-in. */
export const ownId = (id: number) => `own-${id}`;

export const withOwn = (own: OwnCategory[]): Category[] => [
  ...BUILT_IN,
  ...own.map((c) => ({ ...c, id: ownId(c.id), own: true })),
];

export const findCategory = (all: Category[], id: string): Category =>
  all.find((c) => c.id === id) ?? BUILT_IN.at(-1)!;

export const groupsOf = (all: Category[]) => [
  ...new Set(all.map((c) => c.group)),
];

/** Mixed kits hold different things, so each part is drawn by its name. */
export const partKind = (kind: CategoryId, label: string): CategoryId =>
  kind === 'kit' ? guessCategory(label) : kind;

/** Resistors say so themselves; for capacitors the name does. */
export const isSmd = (item: {
  kind: CategoryId;
  name?: string;
  bands?: Bands;
}): boolean =>
  item.bands === SMD ||
  (item.kind === 'capacitor' &&
    /\b(smd|0201|0402|0603|0805|1206)\b/i.test(item.name ?? ''));

/** Whether the values can be told apart as drawings; if not, use a photo. */
export function hasValueArt(item: {
  name: string;
  kind: CategoryId;
  bands: Bands;
  parts: { label: string }[];
}): boolean {
  const all = (test: (label: string) => boolean) =>
    item.parts.every((p) => test(p.label));
  switch (item.kind) {
    case 'resistor':
      return !isSmd(item) && all((l) => parseResistance(l) !== null);
    case 'capacitor':
      return !isSmd(item) && all((l) => capacitanceOf(l) !== null);
    case 'led':
      return all((l) => ledColor(l) !== undefined);
    default:
      return ['diode', 'transistor', 'kit'].includes(item.kind);
  }
}

/** Offered as one-tap details; any other name can be typed. */
export const DETAIL_IDEAS: Partial<Record<CategoryId, string[]>> = {
  cable: ['Length', 'Plugs', 'Standard', 'Colour'],
  computer: ['CPU', 'RAM', 'Disk', 'IP address', 'MAC address', 'System'],
  network: ['IP address', 'MAC address', 'Ports', 'Speed', 'Firmware'],
  storage: ['Capacity', 'Interface', 'Used in'],
  module: ['Chip', 'Voltage', 'Used in'],
  sensor: ['Interface', 'Voltage', 'Used in'],
  power: ['Input', 'Output', 'Plug'],
  connector: ['Pitch', 'Used with'],
  printing: ['Material', 'Colour', 'Weight'],
  tool: ['Brand', 'Size', 'Lent to'],
  other: ['Brand', 'Model', 'Colour'],
};

// Order matters: "sensor module" is a sensor, "LED resistor kit" a resistor.
const GUESSES: [CategoryId, RegExp][] = [
  ['kit', /\b(starter|learning|electronics?) kit\b/i],
  [
    'printing',
    /\b(filament|pla|petg|nozzle|hotend|3d print\w*|build plate)\b/i,
  ],
  [
    'tool',
    /\b(solder\w*|multimeter|tweezers?|screwdriver|crimp\w* tool|pliers|tester|flux)\b/i,
  ],
  ['resistor', /\b(resistors?|potentiometers?|trimpots?)\b/i],
  ['capacitor', /\bcapacitors?\b/i],
  ['transistor', /\b(transistors?|mosfets?|to-92)\b/i],
  ['diode', /\b(diodes?|rectifiers?|zener|schottky)\b/i],
  ['sensor', /\b(sensors?|dht\d+|bme\d+|bmp\d+|ds18b20|pir|radar|ld24\d+)\b/i],
  [
    'network',
    /\b(router|access point|ethernet switch|poe switch|unifi|zigbee (dongle|coordinator)|sfp\+?)\b/i,
  ],
  ['storage', /\b(ssd|hdd|nvme|hard drive|sd card|microsd|enclosure)\b/i],
  ['cable', /\b(cables?|patch cord|cat ?[5-8]e?)\b/i],
  [
    'module',
    /\b(esp32\S*|esp8266|arduino|nano|development board|dev board|relay|module|breakout)\b/i,
  ],
  ['computer', /\b(mini pc|raspberry pi|laptop|server|ram|ddr[345])\b/i],
  [
    'power',
    /\b(power supply|psu|buck|boost|charger|battery|18650|adapter|ups)\b/i,
  ],
  [
    'connector',
    /\b(connectors?|terminals?|headers?|jst|dupont|jumper wires?|heat shrink)\b/i,
  ],
  ['led', /\b(leds?|light[- ]emitting)\b/i],
  ['ic', /\b(ic|chips?|op-?amp|ne555|microcontroller)\b/i],
];

export function guessCategory(title: string): CategoryId {
  return GUESSES.find(([, re]) => re.test(title))?.[0] ?? 'other';
}

export const DEFAULT_GROUP = 'My categories';
