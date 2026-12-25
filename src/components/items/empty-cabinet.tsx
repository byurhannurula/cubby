import Link from 'next/link';

import { PartArt } from '@/components/app/part-art';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function EmptyCabinet({ onAdd }: { onAdd: () => void }) {
  const samples = [
    ['resistor', '4.7 kΩ'],
    ['capacitor', '100 nF'],
    ['led', 'Red'],
    ['diode', '1N4007'],
    ['transistor', '2N2222'],
    ['module', ''],
  ] as const;
  return (
    <div className="max-w-2xl rounded-xl border bg-card p-5">
      <div
        className="grid grid-cols-3 gap-1.5 rounded-lg bg-plate p-1.5 sm:grid-cols-6"
        aria-hidden
      >
        {samples.map(([c, label]) => (
          <span key={c} className="rounded-[4px] bg-plate-cell p-3">
            <PartArt category={c} label={label} className="h-12 w-full" />
          </span>
        ))}
      </div>
      <p className="mt-5 text-lg title-type">Add your first item</p>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">
        Paste an AliExpress link to get the title and the photo, or type the
        details yourself. For many items, import a CSV file with photos.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onAdd}>Add item</Button>
        <Link
          href="/settings#import"
          className={cn(buttonVariants({ variant: 'outline' }))}
        >
          Import files
        </Link>
      </div>
    </div>
  );
}
