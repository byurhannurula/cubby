'use client';

import { useCategories } from '@/components/app/app-data';
import { CategoryDialog } from '@/components/app/category-dialog';
import { PartArt } from '@/components/app/part-art';

export function OwnCategories() {
  const all = useCategories();
  const own = all.filter((c) => c.own);
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-muted-foreground">
        {all.length - own.length} categories are built in. Add your own for
        anything else you want to keep here.
      </p>
      {own.length > 0 && (
        <ul className="w-full divide-y rounded-xl border bg-card">
          {own.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2 pr-2 pl-3">
              <span className="flex h-10 w-14 items-center justify-center rounded-md bg-plate">
                <PartArt category={c.kind} className="size-4/5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight title-type">
                  {c.label}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {c.group}
                </span>
              </span>
              <CategoryDialog category={c} />
            </li>
          ))}
        </ul>
      )}
      <CategoryDialog />
    </div>
  );
}
