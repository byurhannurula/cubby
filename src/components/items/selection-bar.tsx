'use client';

import { Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmButton } from '@/components/app/confirm-button';
import { Button } from '@/components/ui/button';
import { type FullItem, plural } from '@/core/types';
import { deleteItems } from '@/server/actions';

export function SelectionBar({
  chosen,
  total,
  onAll,
  onNone,
}: {
  chosen: FullItem[];
  total: number;
  onAll: () => void;
  onNone: () => void;
}) {
  const all = chosen.length === total && total > 0;
  const names = chosen
    .slice(0, 5)
    .map((i) => i.name)
    .join(', ');
  const more = chosen.length > 5 ? ` and ${chosen.length - 5} more` : '';
  return (
    <div className="sticky top-18 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-input bg-popover py-2 pr-2 pl-4 shadow-md">
      <p className="mr-auto text-sm font-semibold" aria-live="polite">
        {chosen.length} selected
      </p>
      <Button variant="ghost" onClick={all ? onNone : onAll}>
        {all ? 'Clear' : `Select all ${total}`}
      </Button>
      <ConfirmButton
        trigger={
          <Button variant="destructive" disabled={!chosen.length}>
            <Trash2Icon aria-hidden /> Delete
          </Button>
        }
        title={`Delete ${plural(chosen.length, 'item')}?`}
        description={`${names}${more}. Their photos and purchases are deleted too. This cannot be undone.`}
        action={`Delete ${plural(chosen.length, 'item')}`}
        onConfirm={async () => {
          await deleteItems(chosen.map((i) => i.id));
          onNone();
          toast.success(`${plural(chosen.length, 'item')} deleted`);
        }}
      />
    </div>
  );
}
