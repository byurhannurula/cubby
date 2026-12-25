'use client';

import { type Bands, SMD, toBands } from '@/core/values';

import { PartArt } from './part-art';
import { Segmented } from './segmented';

const TYPES = [
  [5, '5 bands'],
  [4, '4 bands'],
  [SMD, 'SMD'],
] as const;

/** Blue, beige or a chip: it decides how the resistors are drawn. */
export function BandsField({
  value,
  onChange,
}: {
  value: Bands;
  onChange: (b: Bands) => void;
}) {
  return (
    <Segmented
      label="Resistor type"
      name="bands"
      value={String(value)}
      onChange={(v) => onChange(toBands(v))}
      options={TYPES.map(([bands, label]) => ({
        value: String(bands),
        label: (
          <>
            <PartArt
              category="resistor"
              label="4.7k"
              bands={bands}
              className="h-4 w-8"
            />
            {label}
          </>
        ),
      }))}
    />
  );
}
