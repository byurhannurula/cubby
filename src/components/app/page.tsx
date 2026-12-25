import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="main"
      className="min-w-0 flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28 sm:px-6 lg:pt-0 lg:pb-12"
    >
      {children}
    </main>
  );
}

export function PageTitle({
  title,
  back,
  children,
}: {
  title: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex min-h-10 items-center justify-between gap-3 lg:mb-6 lg:h-16 lg:border-b">
      <div className="flex min-w-0 items-center gap-1.5">
        {back && (
          <>
            <Link
              href={back.href}
              className="-ml-1.5 rounded-md px-1.5 py-1 text-xl text-muted-foreground hover:text-foreground"
            >
              {back.label}
            </Link>
            <ChevronRightIcon
              className="size-4.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </>
        )}
        <h1 className="truncate text-xl title-type">{title}</h1>
      </div>
      {children}
    </header>
  );
}
