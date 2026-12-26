'use client';

import { useTheme } from 'next-themes';
import { useOptimistic, useSyncExternalStore, useTransition } from 'react';

import { useSettings } from '@/components/app/app-data';
import { Picker } from '@/components/app/picker';
import { Segmented } from '@/components/app/segmented';
import { BandsField } from '@/components/app/bands-field';
import { Input } from '@/components/ui/input';
import { CURRENCIES } from '@/core/money';
import type { Settings } from '@/core/settings';
import { attempt } from '@/lib/attempt';
import { saveSettings } from '@/server/actions';

const never = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

function Row({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {hint && (
          <p className="text-sm leading-snug text-muted-foreground">{hint}</p>
        )}
      </div>
      <div className="shrink-0 sm:w-72 2xl:w-80">{children}</div>
    </div>
  );
}

/** Every change is saved at once; there is no save button to forget. */
export function GeneralSettings() {
  const { theme, setTheme } = useTheme();
  // The server cannot know the theme that this browser saved.
  const isClient = useIsClient();
  const [settings, apply] = useOptimistic(
    useSettings(),
    (now, changes: Partial<Settings>) => ({ ...now, ...changes }),
  );
  const [, startSaving] = useTransition();
  const save = (changes: Partial<Settings>) =>
    startSaving(async () => {
      apply(changes);
      await attempt(() => saveSettings(changes));
    });
  return (
    <div className="divide-y rounded-xl border bg-card">
      <Row title="Theme" hint="Saved for this browser only.">
        <Segmented
          label="Theme"
          value={isClient ? (theme ?? 'system') : 'system'}
          onChange={setTheme}
          options={[
            { value: 'system', label: 'Device' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Row>
      <Row title="Card size" hint="Small cards fit more items on one screen.">
        <Segmented
          label="Card size"
          value={settings.cardSize}
          onChange={(cardSize) => save({ cardSize })}
          options={[
            { value: 'small', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'large', label: 'Large' },
          ]}
        />
      </Row>
      <Row
        title="Places"
        hint="Where each item is kept, for example a cabinet and a drawer number."
      >
        <Segmented
          label="Places"
          value={settings.showPlaces ? 'on' : 'off'}
          onChange={(v) => save({ showPlaces: v === 'on' })}
          options={[
            { value: 'off', label: 'Hidden' },
            { value: 'on', label: 'Shown' },
          ]}
        />
      </Row>
      <Row
        title="Resistor type"
        hint="For new resistor kits. You can change it on each kit."
      >
        <BandsField
          value={settings.bands}
          onChange={(bands) => save({ bands })}
        />
      </Row>
      <Row title="Currency" hint="Selected first when you add a purchase.">
        <Picker
          label="Currency"
          value={settings.currency}
          onChange={(currency) => save({ currency })}
          options={CURRENCIES.map((c) => ({
            value: c,
            label: c === 'EUR' ? 'Euro (EUR)' : 'US dollar (USD)',
          }))}
        />
      </Row>
      <Row title="Store" hint="Filled in when you add a purchase.">
        <Input
          aria-label="Store"
          defaultValue={settings.store}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => {
            const store = e.target.value.trim();
            if (store !== settings.store) save({ store });
          }}
        />
      </Row>
      <Row
        title="Low stock warning"
        hint="For new items: warn when this many pieces are left. Empty means no warning."
      >
        <Input
          aria-label="Low stock warning"
          inputMode="numeric"
          placeholder="No warning"
          defaultValue={settings.lowAt ?? ''}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => {
            const text = e.target.value.trim();
            const lowAt = /^\d+$/.test(text) ? Number(text) : null;
            e.target.value = lowAt === null ? '' : String(lowAt);
            if (lowAt !== settings.lowAt) save({ lowAt });
          }}
        />
      </Row>
      <Row
        title="API"
        hint="Lets scripts on your network read and change items."
      >
        <Segmented
          label="API"
          value={settings.api ? 'on' : 'off'}
          onChange={(v) => save({ api: v === 'on' })}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'on', label: 'On' },
          ]}
        />
      </Row>
    </div>
  );
}
