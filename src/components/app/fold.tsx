import { ChevronRightIcon } from 'lucide-react';

/** A section that is rarely needed: closed, with the main fact in view. */
export function Fold({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-md [&::-webkit-details-marker]:hidden">
        <h3 className="text-base title-type">{title}</h3>
        <span className="flex-1 text-sm text-muted-foreground">{summary}</span>
        <ChevronRightIcon
          className="size-4.5 text-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="pt-1 pb-4">{children}</div>
    </details>
  );
}
