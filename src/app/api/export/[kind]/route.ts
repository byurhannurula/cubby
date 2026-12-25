import { templateCsv } from '@/core/import';
import {
  buildArchive,
  itemsCsv,
  purchasesCsv,
  snapshot,
} from '@/server/archive';

const EXPORTS: Record<
  string,
  { type: string; name: string; body: () => BodyInit }
> = {
  zip: { type: 'application/zip', name: 'backup.zip', body: buildArchive },
  json: {
    type: 'application/json',
    name: 'data.json',
    body: () => JSON.stringify(snapshot(), null, 2),
  },
  items: {
    type: 'text/csv; charset=utf-8',
    name: 'items.csv',
    body: itemsCsv,
  },
  template: {
    type: 'text/csv; charset=utf-8',
    name: 'import-template.csv',
    body: templateCsv,
  },
  purchases: {
    type: 'text/csv; charset=utf-8',
    name: 'purchases.csv',
    body: purchasesCsv,
  },
};

export async function GET(
  _: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  if (!Object.hasOwn(EXPORTS, kind)) return new Response(null, { status: 404 });
  const { type, name, body } = EXPORTS[kind];
  const day = new Date().toISOString().slice(0, 10);
  return new Response(body(), {
    headers: {
      'content-type': type,
      'content-disposition': `attachment; filename="cubby-${day}-${name}"`,
      'cache-control': 'no-store',
    },
  });
}
