import { PartArt } from '@/components/app/part-art';
import { hasValueArt } from '@/core/categories';
import type { FullItem } from '@/core/types';
import { cn } from '@/lib/utils';

import { ValueArt } from './part-tile';

const MAX_CELLS = 30;

/**
 * A photo, or the values of a kit, on a light plate. The plate is light in
 * dark mode too, because shop photos have a white ground.
 */
export function Plate({
  item,
  small,
  full,
  className,
}: {
  item: FullItem;
  small?: boolean;
  /** The photo in its full size, for the open item. */
  full?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'relative block overflow-hidden bg-plate',
        small ? 'rounded-md' : 'rounded-lg',
        className,
      )}
    >
      {/* Out of flow, so tall drawings cannot stretch the plate. */}
      <span className="absolute inset-0">
        <PlateContent item={item} small={small} full={full} />
      </span>
    </span>
  );
}

function PlateContent({
  item,
  small,
  full,
}: {
  item: FullItem;
  small?: boolean;
  full?: boolean;
}) {
  const photo = item.images[0];
  if (item.isKit && item.parts.length > 0 && (!photo || hasValueArt(item))) {
    const parts = item.parts.slice(0, small ? 4 : MAX_CELLS);
    // Flat parts get wide cells, upright parts square ones.
    const flat = item.kind === 'resistor' || item.kind === 'diode';
    const columns = small
      ? 2
      : Math.max(2, Math.ceil(Math.sqrt(parts.length * (flat ? 0.75 : 1.2))));
    return (
      <span
        className={cn('grid size-full', small ? 'gap-px p-px' : 'gap-1 p-1.5')}
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridAutoRows: 'minmax(0, 1fr)',
        }}
      >
        {parts.map((p) => (
          <span
            key={p.id}
            className={cn(
              'flex min-h-0 items-center justify-center rounded-[4px] bg-plate-cell',
              p.quantity === 0 && 'opacity-35',
            )}
          >
            <ValueArt of={item} label={p.label} className="size-full p-[7%]" />
          </span>
        ))}
      </span>
    );
  }
  if (photo)
    return (
      // Already resized and served from disk by /images.
      // oxlint-disable-next-line nextjs/no-img-element
      <img
        src={`/images/${photo}${full ? '' : '?small'}`}
        alt={full ? item.name : ''}
        loading="lazy"
        decoding="async"
        className={cn(
          'size-full object-contain mix-blend-multiply',
          !small && 'p-1.5',
        )}
      />
    );
  return (
    <span className="flex size-full items-center justify-center">
      <PartArt
        category={item.kind}
        label={item.kind === 'ic' ? item.name.split(' ')[0] : undefined}
        bands={item.bands}
        className={small ? 'size-3/4' : 'size-1/2'}
      />
    </span>
  );
}
