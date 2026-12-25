import { revalidatePath } from 'next/cache';

import { restoreArchive } from '@/server/archive';

/** A route, not a server action: a backup with photos passes the body limit. */
export async function POST(request: Request) {
  // There is no login, so another site must not be able to post here.
  const origin = request.headers.get('origin');
  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
    return Response.json({ error: 'Wrong origin' }, { status: 403 });
  try {
    const items = await restoreArchive(
      new Uint8Array(await request.arrayBuffer()),
    );
    revalidatePath('/', 'layout');
    return Response.json({ items });
  } catch (e) {
    console.warn('Restore failed', e);
    return Response.json(
      { error: 'This file is not a Cubby backup. Nothing was changed.' },
      { status: 400 },
    );
  }
}
