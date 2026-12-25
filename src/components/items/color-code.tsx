import { BandList } from '@/components/app/band-list';
import { PartArt } from '@/components/app/part-art';
import {
  type Bands,
  formatResistance,
  parseResistance,
  resistorBands,
} from '@/core/values';

const TYPES: { bands: Bands; name: string }[] = [
  { bands: 5, name: 'Blue, 5 bands, 1 %' },
  { bands: 4, name: 'Beige, 4 bands, 5 %' },
];

/** The bands to look for, whether the value is in stock or not. */
export function ColorCode({ query }: { query: string }) {
  const ohms = parseResistance(query);
  if (!ohms) return null;
  return (
    <section
      aria-label="Resistor colour code"
      className="mb-6 rounded-xl border bg-card p-4"
    >
      <h2 className="text-base title-type">
        Colour code of {formatResistance(ohms)}
      </h2>
      <div className="mt-3 flex flex-wrap gap-x-12 gap-y-3">
        {TYPES.map(({ bands, name }) => {
          const colors = resistorBands(ohms, bands);
          return (
            <div key={bands} className="flex items-center gap-4">
              <span className="flex h-16 w-32 shrink-0 items-center rounded-lg bg-plate px-2">
                {colors && (
                  <PartArt
                    category="resistor"
                    label={formatResistance(ohms)}
                    bands={bands}
                    className="w-full"
                  />
                )}
              </span>
              <span className="min-w-0 text-sm">
                <span className="block text-muted-foreground">{name}</span>
                {colors ? (
                  <span className="mt-1 block font-medium">
                    <BandList colors={colors} />
                  </span>
                ) : (
                  <span className="mt-1 block">
                    {bands} bands cannot show this value.
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
