'use client';

import { usePathname, useSearchParams } from 'next/navigation';

/** Current address with some query parameters changed; null removes one. */
export function useParamHref() {
  const pathname = usePathname();
  const params = useSearchParams();
  return (changes: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, String(v));
    }
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
}
