'use client';

import { FileUpIcon } from 'lucide-react';
import { useCallback, useState, useTransition } from 'react';
import { toast } from 'sonner';

import { useCategories } from '@/components/app/app-data';
import { FormError } from '@/components/app/field';
import { PartArt } from '@/components/app/part-art';
import { Button } from '@/components/ui/button';
import { findCategory, partKind } from '@/core/categories';
import {
  type ImportRow,
  isRemote,
  photoKey,
  readImport,
  rowFromPhoto,
} from '@/core/import';
import { formatPrice } from '@/core/money';
import { parsePartsText } from '@/core/parts';
import { entryCount } from '@/core/types';
import { formatDay } from '@/lib/dates';
import { readPicked } from '@/lib/read-files';
import { photosFailed, uploadPhotos } from '@/lib/upload-photos';
import { cn } from '@/lib/utils';
import { importRows } from '@/server/import-action';

type Loaded = {
  rows: ImportRow[];
  problems: string[];
  photos: Map<string, File>;
};

export function ImportFiles() {
  const categories = useCategories();
  const [loaded, setLoaded] = useState<Loaded>();
  const [off, setOff] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState('');
  const [busy, startWork] = useTransition();

  const read = (files: Iterable<File>) =>
    startWork(async () => {
      setLoaded(undefined);
      setOff(new Set());
      setError('');
      try {
        const { csvs, photos } = await readPicked(files);
        const results = csvs.map((c) => readImport(c, categories));
        const problems = results.flatMap((r) => r.problems);
        let rows = results.flatMap((r) => r.rows);
        if (!csvs.length) rows = [...photos.keys()].map(rowFromPhoto);
        const wanted = new Set<string>();
        for (const r of rows)
          for (const p of r.photos) {
            if (isRemote(p)) continue;
            wanted.add(photoKey(p));
            if (!photos.has(photoKey(p)))
              problems.push(`${r.name}: the photo "${p}" is not in the files.`);
          }
        const unused = [...photos.keys()].filter((k) => !wanted.has(k));
        if (unused.length)
          problems.push(`Photos that no row names: ${unused.join(', ')}.`);
        if (rows.length) setLoaded({ rows, problems, photos });
        else
          setError(
            problems[0] ?? 'No CSV rows and no JPEG, PNG or WebP photos found.',
          );
      } catch (e) {
        setError(
          e instanceof Error && e.message === 'backup'
            ? 'This is a full Cubby backup. Use "Restore a backup" on this page.'
            : 'The file could not be read. Check that the ZIP opens on your computer.',
        );
      }
    });

  const save = ({ rows, photos }: Loaded) =>
    startWork(async () => {
      const chosen = rows.filter((_, i) => !off.has(i));
      let failed = 0;
      try {
        const result = await importRows(chosen);
        let done = 0;
        for (const { row, itemId } of result.needPhotos) {
          setProgress(`Photos ${++done} of ${result.needPhotos.length}`);
          failed += await uploadPhotos(
            itemId,
            chosen[row].photos.flatMap((p) => photos.get(photoKey(p)) ?? []),
          );
        }
        setLoaded(undefined);
        toast.success(
          [
            `${result.added} imported`,
            result.skipped && `${result.skipped} were here already`,
            result.downloads && `${result.downloads} photos are downloading`,
          ]
            .filter(Boolean)
            .join(', '),
        );
        if (failed) setError(photosFailed(failed));
      } catch {
        setError(
          'The import stopped. Choose the same files again: rows that are saved already are skipped.',
        );
      }
      setProgress('');
    });

  const count = loaded ? loaded.rows.length - off.size : 0;
  return (
    <div className="flex flex-col gap-4">
      <label
        className={cn(
          'relative flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-input bg-card p-5 hover:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
          over && 'border-primary bg-accent',
        )}
      >
        <FileUpIcon className="size-6 shrink-0 text-foreground" aria-hidden />
        <span>
          <span className="block font-semibold">
            {busy && !loaded ? 'Reading files' : 'Choose or drop files'}
          </span>
          <span className="block text-sm leading-snug text-muted-foreground">
            A ZIP, or a CSV with its photos. Photos alone make one item each.
          </span>
        </span>
        <input
          type="file"
          multiple
          accept=".zip,.csv,.tsv,.txt,image/jpeg,image/png,image/webp"
          // Covers the box: browsers drop files on a file input natively.
          className="absolute inset-0 cursor-pointer opacity-0"
          onDragEnter={() => setOver(true)}
          onDragLeave={() => setOver(false)}
          onDrop={() => setOver(false)}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            if (files.length) read(files);
          }}
        />
      </label>
      <p className="text-sm leading-snug text-muted-foreground">
        Only a name is required, so products without a listing, price or date
        work too. In the Photos column, write the file names or image links,
        separated by semicolons. Any extra column, such as Length, is saved as a
        detail.{' '}
        <a
          href="/api/export/template"
          download
          className="font-semibold text-foreground underline underline-offset-3"
        >
          Download the CSV template
        </a>
      </p>
      <FormError>{error}</FormError>
      {loaded && (
        <>
          {loaded.problems.length > 0 && (
            <div className="rounded-lg bg-low-soft px-4 py-3 text-low">
              <p className="font-semibold">Check before you import</p>
              <ul className="mt-1 max-h-40 overflow-y-auto text-sm leading-relaxed">
                {loaded.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          <ul className="max-h-[28rem] divide-y overflow-y-auto rounded-xl border bg-card">
            {loaded.rows.map((r, i) => (
              <Preview
                // Rows have no id and never change order.
                // oxlint-disable-next-line react/no-array-index-key
                key={i}
                row={r}
                photos={loaded.photos}
                checked={!off.has(i)}
                onToggle={() => {
                  const next = new Set(off);
                  if (!next.delete(i)) next.add(i);
                  setOff(next);
                }}
              />
            ))}
          </ul>
          <Button
            className="self-start"
            disabled={busy || count === 0}
            onClick={() => save(loaded)}
          >
            {busy
              ? progress || 'Importing'
              : `Import ${count} ${count === 1 ? 'row' : 'rows'}`}
          </Button>
        </>
      )}
    </div>
  );
}

function Preview({
  row,
  photos,
  checked,
  onToggle,
}: {
  row: ImportRow;
  photos: Map<string, File>;
  checked: boolean;
  onToggle: () => void;
}) {
  const categories = useCategories();
  const file = row.photos.map((p) => photos.get(photoKey(p))).find(Boolean);
  const remote = row.photos.find(isRemote);
  const showFile = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !file) return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );
  const parts = parsePartsText(row.values, row.kind, row.each);
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent/50">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="size-4.5 shrink-0 accent-primary"
        />
        <span className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-plate">
          {file || remote ? (
            // oxlint-disable-next-line nextjs/no-img-element
            <img
              ref={showFile}
              src={file ? undefined : remote}
              alt=""
              referrerPolicy="no-referrer"
              className="size-full object-cover"
            />
          ) : (
            <PartArt
              category={partKind(row.kind, parts[0]?.label ?? row.name)}
              label={parts[0]?.label}
              className="size-4/5"
            />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm leading-tight title-type">
            {row.name}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {[
              row.newCategory
                ? `${row.newCategory} (new category)`
                : findCategory(categories, row.category).label,
              parts.length
                ? entryCount(row.kind, parts.length)
                : `${row.quantity} pcs`,
              row.boughtOn && formatDay(row.boughtOn),
              row.place,
              ...row.details.map((d) => `${d.name}: ${d.value}`),
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </span>
        {row.priceCents !== null && (
          <span className="text-sm title-type">
            {formatPrice(row.priceCents, row.currency)}
          </span>
        )}
      </label>
    </li>
  );
}
