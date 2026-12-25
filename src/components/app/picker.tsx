'use client';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type Option<T extends string> = {
  value: T;
  label: string;
  group?: string;
};

/** A dropdown from a list of options, with headings when they have groups. */
export function Picker<T extends string>({
  options,
  value,
  defaultValue,
  name,
  label,
  onChange,
}: {
  options: Option<T>[];
  value?: T;
  defaultValue?: T;
  name?: string;
  /** For screen readers, when no Field is around it. */
  label?: string;
  onChange?: (value: T) => void;
}) {
  const groups = Map.groupBy(options, (o) => o.group ?? '');
  return (
    <Select
      items={options}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => v !== null && onChange?.(v as T)}
    >
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        {[...groups].map(([group, list]) => (
          <SelectGroup key={group}>
            {group && <SelectLabel>{group}</SelectLabel>}
            {list.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
