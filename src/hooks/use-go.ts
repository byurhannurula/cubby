'use client';

import { usePathname, useRouter } from 'next/navigation';

import { isSamePage, pushQuery } from '@/lib/shallow';

/** Opens an address, without a request when only the filter changes. */
export function useGo() {
  const pathname = usePathname();
  const router = useRouter();
  return (href: string) =>
    isSamePage(pathname, href) ? pushQuery(href) : router.push(href);
}
