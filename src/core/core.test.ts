import { describe, expect, test } from 'vitest';

import { findCategory, guessCategory, partKind, withOwn } from './categories';
import { parseCsv, parseDate, toCsv } from './csv';
import { cleanProductUrl, shortTitle } from './shop';
import { readImport, rowFromPhoto, templateCsv, writeDetails } from './import';
import { usdPerEur } from './fx';
import { inEur, parseMoney, sumEur } from './money';
import { parsePartsText, PRESETS } from './parts';
import { partMatches } from './search';
import {
  capacitorCode,
  formatCapacitance,
  formatResistance,
  parseCapacitance,
  parseResistance,
  resistorBands,
  SMD,
  toBands,
} from './values';

describe('resistors', () => {
  test.each([
    ['10k', 10_000],
    ['4k7', 4700],
    ['4.7 kΩ', 4700],
    ['4,7k', 4700],
    ['2R2', 2.2],
    ['220', 220],
    ['1M', 1_000_000],
    ['10 ohm', 10],
    ['1N4007', null],
  ])('parses %s', (s, ohms) => expect(parseResistance(s)).toBe(ohms));

  test('prints one spelling', () => {
    expect(formatResistance(4700)).toBe('4.7 kΩ');
    expect(formatResistance(1e6)).toBe('1 MΩ');
    expect(formatResistance(2.2)).toBe('2.2 Ω');
  });

  test.each([
    [10_000, 'brown black black red brown'],
    [4700, 'yellow violet black brown brown'],
    [220, 'red red black black brown'],
    [1_000_000, 'brown black black yellow brown'],
    [10, 'brown black black gold brown'],
    [2.2, 'red red black silver brown'],
  ])('bands of %d ohm', (ohms, names) =>
    expect(
      resistorBands(ohms)
        ?.map((b) => b.name)
        .join(' '),
    ).toBe(names),
  );

  test.each([
    [10_000, 'brown black orange gold'],
    [4700, 'yellow violet red gold'],
    [220, 'red red brown gold'],
    [4.7, 'yellow violet gold gold'],
  ])('four bands of %d ohm', (ohms, names) =>
    expect(
      resistorBands(ohms, 4)
        ?.map((b) => b.name)
        .join(' '),
    ).toBe(names),
  );

  test('an SMD chip has no bands', () => {
    expect(resistorBands(10_000, SMD)).toBeNull();
    expect([toBands('0'), toBands('4'), toBands(null)]).toEqual([SMD, 4, 5]);
  });

  test('4.99 kΩ needs five bands', () => {
    expect(resistorBands(4990, 4)).toBeNull();
    expect(resistorBands(4990, 5)).not.toBeNull();
  });

  test('no bands for a value five bands cannot show', () => {
    expect(resistorBands(12_345)).toBeNull();
    expect(resistorBands(0)).toBeNull();
  });
});

describe('capacitors', () => {
  test.each([
    ['100nF', 100_000],
    ['0.1uF', 100_000],
    ['0.1 µF', 100_000],
    ['104', 100_000],
    ['4n7', 4700],
    ['22pF', 22],
    ['470uF', 470_000_000],
  ])('parses %s', (s, pf) => expect(parseCapacitance(s)).toBe(pf));

  test('prints value and disc code', () => {
    expect(formatCapacitance(100_000)).toBe('100 nF');
    expect(formatCapacitance(4_700_000)).toBe('4.7 µF');
    expect(capacitorCode(100_000)).toBe('104');
    expect(capacitorCode(4700)).toBe('472');
    expect(capacitorCode(22)).toBe('22');
  });
});

describe('kit contents', () => {
  test('reads counts and joins repeated values', () => {
    expect(
      parsePartsText('10K x20, 22k: 15\n4k7 5pcs; 10kΩ', 'resistor', 1),
    ).toEqual([
      { label: '10 kΩ', quantity: 21 },
      { label: '22 kΩ', quantity: 15 },
      { label: '4.7 kΩ', quantity: 5 },
    ]);
  });

  test('keeps the voltage of electrolytics', () => {
    expect(parsePartsText('100uF 16V x10', 'capacitor', 1)).toEqual([
      { label: '100 µF 16 V', quantity: 10 },
    ]);
  });

  test('presets add up to what the box says', () => {
    const total = (id: string) => {
      const p = PRESETS.find((x) => x.id === id)!;
      const parts = parsePartsText(p.text, p.category, p.each);
      return [parts.length, parts.reduce((n, x) => n + x.quantity, 0)];
    };
    expect(total('resistor-30')).toEqual([30, 600]);
    expect(total('diode-100')).toEqual([8, 100]);
    expect(total('capacitor-ceramic-30')).toEqual([30, 300]);
    expect(total('capacitor-electrolytic-470')).toEqual([12, 120]);
    expect(total('capacitor-smd-30')).toEqual([30, 1200]);
    expect(total('transistor-18')).toEqual([18, 180]);
  });
});

describe('search', () => {
  test('matches the value, not the digits', () => {
    expect(partMatches({ label: '10 kΩ' }, 'resistor', '10k')).toBe(true);
    expect(partMatches({ label: '510 kΩ' }, 'resistor', '10k')).toBe(false);
    expect(partMatches({ label: '100 nF' }, 'capacitor', '104')).toBe(true);
    expect(partMatches({ label: '100 µF 16 V' }, 'capacitor', '100uf')).toBe(
      true,
    );
    expect(partMatches({ label: '1N4007' }, 'diode', '4007')).toBe(true);
  });
});

describe('money', () => {
  test.each([
    ['8.35', 835],
    ['8,35', 835],
    ['€ 1.234,50', 123_450],
    ['US $1,234.50', 123_450],
    ['1,234', 123_400],
    ['free', null],
    ['5,20 лв.', 520],
    ['€ 3.49.', 349],
    ['€3.49 x 2', 349],
    ['0.125', 13],
    ['1 234,50 лв', 123_450],
    ['-5', null],
  ])('parses %s', (s, cents) => expect(parseMoney(s)).toBe(cents));

  test('converts dollars with the rate of their month', () => {
    const usd = (boughtOn: string) =>
      inEur({ priceCents: 1000, currency: 'USD', boughtOn });
    expect(usd('2021-01-15')).toBe(Math.round(1000 / usdPerEur('2021-01-01')));
    expect(usd('2021-01-15')).not.toBe(usd('2022-09-15'));
    // No date, and months after the table, use the last known rate.
    expect(usd('')).toBe(usd('2099-01-01'));
  });

  test('sums in euro and skips unknown prices', () => {
    const boughtOn = '2024-05-01';
    expect(
      sumEur([
        { priceCents: 1000, currency: 'EUR', boughtOn },
        { priceCents: null, currency: 'USD', boughtOn },
      ]),
    ).toBe(1000);
  });
});

describe('csv', () => {
  test('survives a round trip', () => {
    const rows = [
      ['a "b"', 'x,y'],
      ['two\nlines', 'кит'],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  test('an inch mark is not a quote', () => {
    expect(parseCsv('Name,Qty\n3.5" HDD case,1\nESP32,2')).toEqual([
      ['Name', 'Qty'],
      ['3.5" HDD case', '1'],
      ['ESP32', '2'],
    ]);
  });

  test('defuses formulas', () => {
    expect(toCsv([['=1+1']])).toContain("'=1+1");
  });

  test('dates', () => {
    expect(parseDate('25.12.2026')).toBe('2026-12-25');
    expect(parseDate('2024-02-31')).toBeNull();
  });

  test('titles and links', () => {
    expect(
      cleanProductUrl(
        'https://www.aliexpress.us/item/3256806520217314.html?gatewayAdapt=x',
      ),
    ).toBe('https://www.aliexpress.com/item/3256806520217314.html');
    expect(cleanProductUrl('javascript:alert(1)')).not.toMatch(/^javascript/);
    expect(
      shortTitle(
        'ESP32-C3 Super Mini Development Board WiFi Bluetooth 5.0 Module',
      ).length,
    ).toBeLessThanOrEqual(48);
    expect(
      shortTitle(
        '600 Pcs Metal Film Resistor Kit Assorted Kit 30 Values Metal Film Resistor - AliExpress 502',
      ),
    ).toBe('Metal Film Resistor Kit');
  });

  test('guesses the category', () => {
    expect(guessCategory('600 Pcs Metal Film Resistor Kit')).toBe('resistor');
    expect(guessCategory('ESP32-C3 Super Mini Development Board')).toBe(
      'module',
    );
    expect(guessCategory('Cat6 patch cable 0.5m')).toBe('cable');
  });
});

describe('own categories', () => {
  const all = withOwn([
    { id: 3, label: 'Antennas', group: 'Radio', kind: 'connector' },
  ]);

  test('join the built-in ones; a missing one falls back to Other', () => {
    expect(findCategory(all, 'own-3').label).toBe('Antennas');
    expect(findCategory(all, 'own-9').id).toBe('other');
  });

  test('parts of a mixed kit are drawn by their name', () => {
    expect(partKind('kit', 'PIR sensor')).toBe('sensor');
    expect(partKind('led', 'Red')).toBe('led');
  });
});

const read = (csv: string) =>
  readImport(
    csv,
    withOwn([{ id: 3, label: 'Antennas', group: 'Radio', kind: 'connector' }]),
  );

describe('import', () => {
  test('known, own and new categories', () => {
    const { rows } = read(
      'Name,Category\nA,cables\nB,antennas\nC,Board games\nCat6 cable,',
    );
    expect(rows.map((r) => [r.category, r.newCategory])).toEqual([
      ['cable', ''],
      ['own-3', ''],
      ['other', 'Board games'],
      ['cable', ''],
    ]);
  });

  test('details survive export and import; extra columns join them', () => {
    const text = writeDetails([
      { name: 'Length', value: '2 m' },
      { name: 'URL', value: 'http://a; b' },
    ]);
    const { rows } = read(`Name,Details,Plugs\nCable,"${text}",USB-C`);
    expect(rows[0].details).toEqual([
      { name: 'Length', value: '2 m' },
      { name: 'URL', value: 'http://a, b' },
      { name: 'Plugs', value: 'USB-C' },
    ]);
  });

  test('finds columns of an order export by name', () => {
    const { rows, problems } = read(
      'Order Id;Order Date;Product Title;Product Image Url;Product Link;Item Price;Quantity;Store Name\n' +
        '123;Dec 5, 2024;Resistor kit;//ae01.alicdn.com/a.jpg;//www.aliexpress.com/item/1005.html?x=1;US $2,99;2;AOKIN\n',
    );
    expect(problems).toEqual([]);
    expect(rows).toMatchObject([
      {
        name: 'Resistor kit',
        category: 'resistor',
        boughtOn: '2024-12-05',
        priceCents: 299,
        currency: 'USD',
        quantity: 2,
        orderNo: '123',
        store: 'AOKIN',
        url: 'https://www.aliexpress.com/item/1005.html',
        photos: ['https://ae01.alicdn.com/a.jpg'],
      },
    ]);
  });

  test('stores lev in euro', () => {
    expect(read('Name,Price\nKit,"4,20 лв"').rows[0]).toMatchObject({
      priceCents: 215,
      currency: 'EUR',
    });
  });

  test('needs only a name', () => {
    expect(read('Name\nESP32 board').rows).toMatchObject([
      {
        name: 'ESP32 board',
        category: 'module',
        priceCents: null,
        boughtOn: '',
      },
    ]);
    expect(read('Price\n3').rows).toEqual([]);
  });

  test('keeps a row with an unreadable price and says so', () => {
    const { rows, problems } = read('Name,Price\nFuse,soon\n,2');
    expect(rows).toHaveLength(1);
    expect(problems).toEqual([
      'Row 2: "soon" is not a price.',
      'Row 3 has no name and is left out.',
    ]);
  });

  test('joins one value per line into a kit', () => {
    const { rows } = read(
      'Item,Category,Value,Quantity\nKit,Resistors,10 Ω,20\nKit,Resistors,22 Ω,7',
    );
    expect(rows).toHaveLength(1);
    expect(parsePartsText(rows[0].values, 'resistor', 1)).toEqual([
      { label: '10 Ω', quantity: 20 },
      { label: '22 Ω', quantity: 7 },
    ]);
  });

  test('cuts a long cell and reports it', () => {
    const { rows, problems } = read(
      `Name,Slot\nESP32,${'x'.repeat(30)}\nRelay,A1`,
    );
    expect(rows.map((r) => r.slot)).toEqual(['x'.repeat(20), 'A1']);
    expect(problems).toEqual(['Row 2: Slot is cut to 20 characters.']);
  });

  test('a decimal comma stays in one value', () => {
    const [kit] = read(
      'Name,Category,Value,Quantity\nKit,Resistors,"4,7k",5',
    ).rows;
    expect(parsePartsText(kit.values, 'resistor', 1)).toEqual([
      { label: '4.7 kΩ', quantity: 5 },
    ]);
  });

  test('reads its own template', () => {
    const { rows, problems } = read(templateCsv());
    expect(problems).toEqual([]);
    expect(rows[0]).toMatchObject({
      each: 20,
      place: 'Drawer cabinet',
      slot: 'A1',
      priceCents: 299,
      boughtOn: '2024-11-11',
      photos: ['resistor-kit.jpg', 'resistor-kit-back.jpg'],
    });
    expect(rows[1]).toMatchObject({ category: 'module', quantity: 3 });
  });

  test('names an item after its photo', () => {
    expect(rowFromPhoto('img/usb-c_buck-converter.jpg')).toMatchObject({
      name: 'Usb c buck converter',
      category: 'power',
    });
  });
});
