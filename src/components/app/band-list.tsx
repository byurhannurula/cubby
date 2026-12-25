import type { Band } from '@/core/values';

/** Colour names with a swatch, in reading order. */
export function BandList({ colors }: { colors: Band[] }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
      {colors.map((c, i) => (
        // A colour can repeat, so its place is the identity.
        // oxlint-disable-next-line react/no-array-index-key
        <span key={i} className="flex items-center gap-1">
          <span
            className="size-3 rounded-[3px] ring-1 ring-foreground/15"
            style={{ background: c.hex }}
          />
          {c.name}
        </span>
      ))}
    </span>
  );
}
