'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';

import { Input } from '@/components/ui/input';

/** Free text with suggestions; anything can be typed. */
export function SuggestInput({
  name,
  items,
  defaultValue,
  placeholder,
}: {
  name: string;
  items: string[];
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <Autocomplete.Root
      items={items}
      defaultValue={defaultValue}
      openOnInputClick
    >
      <Autocomplete.Input
        render={
          <Input name={name} placeholder={placeholder} autoComplete="off" />
        }
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner
          sideOffset={4}
          align="start"
          className="isolate z-50 data-empty:hidden"
        >
          <Autocomplete.Popup className="max-h-64 w-(--anchor-width) overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 data-empty:hidden">
            <Autocomplete.List>
              {(item: string) => (
                <Autocomplete.Item
                  key={item}
                  value={item}
                  className="cursor-default rounded-md px-2 py-1.5 text-base outline-none data-highlighted:bg-accent md:text-sm"
                >
                  {item}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
