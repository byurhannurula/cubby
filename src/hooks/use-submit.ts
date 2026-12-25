'use client';

import { useState, useTransition } from 'react';

type Failure = { ok: false; error: string };

/** The state of a form that sends itself to a server action. */
export function useSubmit<R extends { ok: true }>(
  action: (form: FormData) => Promise<R | Failure>,
  onDone: (result: R) => void,
) {
  const [error, setError] = useState('');
  const [saving, startSaving] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // React events bubble through portals: a form in a dialog would also
    // send the form around it.
    e.stopPropagation();
    const form = new FormData(e.currentTarget);
    startSaving(async () => {
      try {
        const result = await action(form);
        setError(result.ok ? '' : result.error);
        if (result.ok) onDone(result);
      } catch {
        setError('It was not saved. Check the connection and try again.');
      }
    });
  };
  return { error, saving, onSubmit };
}
