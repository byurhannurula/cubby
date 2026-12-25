import { PartArt } from '@/components/app/part-art';
import { type CategoryId, isSmd, partKind } from '@/core/categories';
import { type FullItem, isPartLow, type Part } from '@/core/types';
import { type Bands, SMD } from '@/core/values';
import { cn } from '@/lib/utils';

/** One value of an item, drawn by its own kind in a mixed kit. */
export const ValueArt = ({
  of,
  label,
  className,
}: {
  of: { kind: CategoryId; name?: string; bands?: Bands };
  label: string;
  className?: string;
}) => (
  <PartArt
    category={partKind(of.kind, label)}
    label={label}
    bands={isSmd(of) ? SMD : of.bands}
    className={className}
  />
);

/** A value of a kit with its count. */
export function PartTile({
  item,
  part,
  drawn,
  compact,
  selected,
  onClick,
}: {
  item: FullItem;
  part: Part;
  /** Whether the values of this item have their own drawings. */
  drawn: boolean;
  compact?: boolean;
  selected?: boolean;
  onClick: () => void;
}) {
  const low = isPartLow(item, part);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'flex w-full flex-col items-center rounded-lg bg-secondary/70 text-center hover:bg-secondary',
        compact ? 'px-1 pt-2 pb-1.5 text-xs' : 'px-1.5 pt-2.5 pb-2 text-sm',
        selected && 'ring-2 ring-brand',
      )}
    >
      {drawn && (
        <ValueArt
          of={item}
          label={part.label}
          className={cn(
            'mb-1.5 w-full',
            compact ? 'h-7' : 'h-8',
            part.quantity === 0 && 'opacity-30',
          )}
        />
      )}
      <span className="leading-tight font-semibold">{part.label}</span>
      <span
        className={cn(
          'mt-0.5 text-xs leading-tight text-muted-foreground',
          low && 'font-semibold text-low',
        )}
      >
        {part.quantity}
        {low && <span className="sr-only">, running low</span>}
      </span>
    </button>
  );
}
