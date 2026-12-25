import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { dataDir, imagesDir } from './db/connection';

export const IMAGE_FILE = /^[\w-]+\.webp$/;
const MAX_BYTES = 25 * 1024 * 1024;

// One photo at a time on a small home server; its cache would only hold RAM.
sharp.cache(false);
sharp.concurrency(1);

const thumbsDir = () => path.join(dataDir(), 'thumbs');

export async function saveImage(bytes: ArrayBuffer): Promise<string> {
  const file = `${randomUUID()}.webp`;
  await sharp(Buffer.from(bytes))
    // Phones store portrait photos sideways with an EXIF flag.
    .rotate()
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(imagesDir(), file));
  return file;
}

/** Copies a shop photo, so it stays after the listing is gone. */
export async function saveRemoteImage(url: string): Promise<string | null> {
  try {
    if (new URL(url).protocol !== 'https:') return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/'))
      return null;
    if (Number(res.headers.get('content-length')) > MAX_BYTES) return null;
    return await saveImage(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * The size for cards, sharp on a 2x screen. Made at the first view and kept
 * on disk, so old photos, uploads and restored ones need no extra step.
 */
export async function readThumb(file: string): Promise<Buffer> {
  const target = path.join(thumbsDir(), file);
  try {
    return await readFile(target);
  } catch {
    await mkdir(thumbsDir(), { recursive: true });
    const bytes = await sharp(path.join(imagesDir(), file))
      .resize(440, 440, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();
    // Under another name first: parallel requests must not read half a file.
    const temporary = `${target}.${randomUUID()}`;
    await writeFile(temporary, bytes);
    await rename(temporary, target);
    return bytes;
  }
}

export const readImage = (file: string) =>
  readFile(path.join(imagesDir(), file));

/** A restored backup can bring other bytes under a known name. */
export const clearThumbs = () =>
  rm(thumbsDir(), { recursive: true, force: true });

export async function deleteImageFiles(files: string[]) {
  await Promise.all(
    files.flatMap((f) =>
      [imagesDir(), thumbsDir()].map((dir) =>
        rm(path.join(dir, f), { force: true }),
      ),
    ),
  );
}
