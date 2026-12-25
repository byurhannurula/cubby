import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/** The label wraps the control, so no ids are needed. */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Label
      className={cn(
        'flex flex-col items-stretch gap-1.5 text-[15px]',
        className,
      )}
    >
      <span className="font-semibold">{label}</span>
      {children}
      {hint && (
        <span className="text-sm leading-snug font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </Label>
  );
}

export function FormError({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-destructive/10 px-3 py-2 font-medium text-destructive"
    >
      {children}
    </p>
  );
}
