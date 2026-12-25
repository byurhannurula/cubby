'use client';

import { CameraIcon, Trash2Icon } from 'lucide-react';
import { useTransition } from 'react';
import { toast } from 'sonner';

import { ConfirmButton } from '@/components/app/confirm-button';
import { Button } from '@/components/ui/button';
import type { FullItem } from '@/core/types';
import { photosFailed, uploadPhotos } from '@/lib/upload-photos';
import { deletePhoto } from '@/server/actions';

export function Photos({ item }: { item: FullItem }) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-base title-type">Photos</h3>
        <PhotoButton itemId={item.id} />
      </div>
      {item.images.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {item.images.map((file) => (
            <li
              key={file}
              className="relative aspect-square overflow-hidden rounded-lg bg-plate"
            >
              <a href={`/images/${file}`} target="_blank" rel="noreferrer">
                {/* oxlint-disable-next-line nextjs/no-img-element */}
                <img
                  src={`/images/${file}?small`}
                  alt={item.name}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </a>
              <span className="absolute right-2 bottom-2">
                <RemovePhoto itemId={item.id} file={file} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PhotoButton({ itemId }: { itemId: number }) {
  const [busy, startTransition] = useTransition();
  return (
    <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm font-semibold hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <CameraIcon className="size-4" aria-hidden />
      {busy ? 'Adding' : 'Add photo'}
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          startTransition(async () => {
            const failed = await uploadPhotos(itemId, files);
            if (failed) toast.error(photosFailed(failed));
          });
        }}
      />
    </label>
  );
}

function RemovePhoto({ itemId, file }: { itemId: number; file: string }) {
  return (
    <ConfirmButton
      trigger={
        <Button variant="outline" size="icon">
          <Trash2Icon aria-hidden />
          <span className="sr-only">Remove photo</span>
        </Button>
      }
      title="Remove this photo?"
      description="The photo file is deleted from the server."
      action="Remove photo"
      onConfirm={() => deletePhoto(itemId, file)}
    />
  );
}
