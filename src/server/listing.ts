import 'server-only';

import { cleanProductUrl, isAliExpress } from '@/core/shop';

type Listing = { url: string; title: string; image: string };

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

function meta(html: string, property: string): string {
  const tag = new RegExp(
    `<meta[^>]*(?:property|name)=["']${property}["'][^>]*>`,
    'i',
  ).exec(html)?.[0];
  return decode(/content=(["'])(.*?)\1/i.exec(tag ?? '')?.[2] ?? '').trim();
}

/**
 * Reads title and photo from the page's share tags. Limited to AliExpress
 * hosts, so the server cannot be used to read other machines at home.
 */
export async function readListing(input: string): Promise<Listing | null> {
  // The app's share text puts words around a short link.
  const link = /https?:\/\/\S+/.exec(input)?.[0] ?? input;
  let url = cleanProductUrl(link);
  for (let hop = 0; hop < 6; hop++) {
    if (!url || !isAliExpress(new URL(url).hostname)) return null;
    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'user-agent': BROWSER_UA, 'accept-language': 'en' },
      signal: AbortSignal.timeout(15_000),
    });
    const next = res.headers.get('location');
    if (next) {
      url = new URL(next, url).toString();
      continue;
    }
    if (!res.ok) return null;
    const html = await res.text();
    const title = meta(html, 'og:title').replace(/\s*-\s*AliExpress.*$/i, '');
    if (!title) return null;
    return {
      url: cleanProductUrl(url),
      title,
      image: meta(html, 'og:image').replace(/^\/\//, 'https://'),
    };
  }
  return null;
}
