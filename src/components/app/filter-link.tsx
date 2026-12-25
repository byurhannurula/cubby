'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { isSamePage, pushQuery } from '@/lib/shallow';

/** A real link that needs no request when only the filter changes. */
export function FilterLink({
  href,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const samePage = isSamePage(usePathname(), href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={samePage ? false : undefined}
      onNavigate={(e) => {
        if (!samePage) return;
        e.preventDefault();
        pushQuery(href);
      }}
    />
  );
}
