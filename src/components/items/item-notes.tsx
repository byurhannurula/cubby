'use client';

import { useId } from 'react';

import { Textarea } from '@/components/ui/textarea';
import { LIMITS } from '@/core/limits';
import type { FullItem } from '@/core/types';
import { useAutosave } from '@/hooks/use-autosave';
import { saveNotes } from '@/server/actions';

const STATUS = {
  idle: '',
  saving: 'Saving',
  saved: 'Saved',
  failed: 'Not saved',
};

/** Always ready to type in: "used 1.5 m" must not need the edit form. */
export function Notes({ item }: { item: FullItem }) {
  const id = useId();
  const { state, change, flush } = useAutosave(item.notes, (text) =>
    saveNotes(item.id, text),
  );
  return (
    <section>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={id} className="text-base title-type">
          Notes
        </label>
        <output className="text-xs text-muted-foreground">
          {STATUS[state]}
        </output>
      </div>
      <Textarea
        id={id}
        defaultValue={item.notes}
        maxLength={LIMITS.notes}
        placeholder="Used 1.5 m for the desk, 3.5 m left"
        className="field-sizing-content min-h-11 resize-none"
        onChange={(e) => change(e.target.value)}
        onBlur={() => void flush()}
      />
    </section>
  );
}
