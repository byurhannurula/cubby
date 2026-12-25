import { addPhotos } from '@/server/actions';

/**
 * One request per photo: together, a few phone photos pass the size limit
 * of a request. Returns how many were not saved.
 */
export async function uploadPhotos(itemId: number, files: Iterable<File>) {
  let failed = 0;
  for (const file of files) {
    const form = new FormData();
    form.append('photos', file);
    const saved = await addPhotos(itemId, form).catch(() => null);
    if (!saved?.ok) failed++;
  }
  return failed;
}

export const photosFailed = (n: number) =>
  `${n} ${n === 1 ? 'photo was' : 'photos were'} not saved. Use JPEG, PNG or WebP under 25 MB.`;
