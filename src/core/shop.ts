/** Drops tracking parameters: an AliExpress item is fully named by its id. */
export function cleanProductUrl(input: string): string {
  const s = input.trim().replace(/^\/\//, 'https://');
  if (!s) return '';
  let url: URL;
  try {
    url = new URL(/^https?:/i.test(s) ? s : `https://${s}`);
  } catch {
    return '';
  }
  const id = /\/item\/(?:[^/]*\/)?(\d+)\.html/.exec(url.pathname)?.[1];
  if (id && isAliExpress(url.hostname))
    return `https://www.aliexpress.com/item/${id}.html`;
  return url.toString();
}

export const isAliExpress = (host: string) =>
  /(^|\.)aliexpress\.(com|us|ru)$/i.test(host);

/** Shop titles are keyword lists; keep the first name in them. */
export function shortTitle(title: string): string {
  const clean = title
    .replace(/\s*[-|]\s*AliExpress.*$/i, '')
    .replace(/^\d+\s*(?:pcs|pieces|pc)(?:\s*\/\s*(?:set|lot|bag))?\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  // "Metal Film Resistor Kit Assorted Kit 30 Values ..." stops at "Kit".
  const kit = /^(?:\S+ ){1,6}?(?:kit|set)\b/i.exec(clean)?.[0];
  if (kit) return kit;
  if (clean.length <= 48) return clean;
  const cut = clean.slice(0, 48);
  return cut
    .slice(0, Math.max(cut.lastIndexOf(' '), 24))
    .replace(/[\s,/-]+$/, '');
}
