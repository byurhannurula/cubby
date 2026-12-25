import { IMAGE_FILE, readImage, readThumb } from '@/server/images';

/** `?small` gives the card size. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!IMAGE_FILE.test(file)) return new Response(null, { status: 404 });
  const small = new URL(request.url).searchParams.has('small');
  try {
    const bytes = await (small ? readThumb(file) : readImage(file));
    return new Response(new Uint8Array(bytes), {
      headers: {
        'content-type': 'image/webp',
        // Names are random and never reused.
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
