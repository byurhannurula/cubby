import { unzip } from 'fflate';

import { photoKey } from '@/core/import';

export type Picked = { csvs: string[]; photos: Map<string, File> };

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

/** Excel on a Bulgarian Windows still saves CSV as windows-1251. */
function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1251').decode(bytes);
  }
}

const unzipFile = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new Promise<Record<string, Uint8Array<ArrayBuffer>>>(
    (resolve, reject) =>
      unzip(bytes, (err, files) =>
        err
          ? reject(err)
          : resolve(files as Record<string, Uint8Array<ArrayBuffer>>),
      ),
  );
};

/** Sorts CSV, photos and the contents of ZIP files, picked in any mix. */
export async function readPicked(files: Iterable<File>): Promise<Picked> {
  const picked: Picked = { csvs: [], photos: new Map() };
  const add = async (path: string, file: File) => {
    // macOS adds hidden copies to every ZIP it makes.
    if (path.startsWith('__MACOSX/') || photoKey(path).startsWith('.')) return;
    const ext = path.split('.').at(-1)?.toLowerCase() ?? '';
    if (['csv', 'tsv', 'txt'].includes(ext))
      picked.csvs.push(decodeText(new Uint8Array(await file.arrayBuffer())));
    else if (ext in TYPES) picked.photos.set(photoKey(path), file);
  };
  for (const file of files) {
    if (!/\.zip$/i.test(file.name)) {
      await add(file.name, file);
      continue;
    }
    const entries = await unzipFile(file);
    if ('cubby.json' in entries) throw new Error('backup');
    for (const [path, bytes] of Object.entries(entries)) {
      const ext = path.split('.').at(-1)?.toLowerCase() ?? '';
      await add(path, new File([bytes], path, { type: TYPES[ext] }));
    }
  }
  return picked;
}
