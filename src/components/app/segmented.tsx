'use client';

import { cn } from '@/lib/utils';

/** Two to four choices that stay visible. Works inside forms by `name`. */
export function Segmented<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name?: string;
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset
      aria-label={label}
      className="flex min-w-0 rounded-lg bg-secondary p-1"
    >
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            'flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-sm whitespace-nowrap text-muted-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring',
            value === o.value &&
              'bg-card font-semibold text-foreground shadow-xs dark:bg-input',
          )}
        >
          <input
            type="radio"
            name={name ?? label}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
