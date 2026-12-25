'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { ConfirmButton } from '@/components/app/confirm-button';
import { Field } from '@/components/app/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function RestoreBackup() {
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const restore = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/restore', { method: 'POST', body: file });
      const body = (await res.json()) as { items?: number; error?: string };
      if (res.ok) {
        toast.success(`${body.items} items restored`);
        router.refresh();
      } else toast.error(body.error);
    } catch {
      toast.error('The upload did not finish. Try again.');
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <Field label="Backup ZIP">
        <Input
          type="file"
          accept=".zip,application/zip"
          className="py-1.5"
          onChange={(e) => setFile(e.target.files?.[0])}
        />
      </Field>
      <ConfirmButton
        trigger={
          <Button
            variant="outline"
            className="self-start"
            disabled={!file || busy}
          >
            {busy ? 'Restoring' : 'Restore backup'}
          </Button>
        }
        title="Replace everything?"
        description="All current items are replaced by the backup. A copy of the current database is saved in the backups folder first."
        action="Replace everything"
        onConfirm={restore}
      />
    </div>
  );
}
