import {
  ArchiveIcon,
  CircleHelpIcon,
  FileUpIcon,
  LayoutGridIcon,
  type LucideIcon,
  MapPinIcon,
  MoonIcon,
  PlusIcon,
  ReceiptTextIcon,
  SettingsIcon,
  SunIcon,
  SunMoonIcon,
  TagIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useTheme } from 'next-themes';

import { useItems, useSettings } from '@/components/app/app-data';
import { isLow, isUnchecked } from '@/core/types';

export type Action = {
  label: string;
  /** Other words a person may type for it. */
  words: string;
  icon: LucideIcon;
  hint?: string;
  run: () => void;
};

/** Every page and action of the app. A new one gets its entry here. */
export function useCommands({
  go,
  add,
  close,
}: {
  go: (href: string) => () => void;
  add: () => () => void;
  close: () => void;
}) {
  const items = useItems();
  const { showPlaces } = useSettings();
  const { setTheme } = useTheme();

  const unchecked = items.filter(isUnchecked).length;
  const low = items.filter(isLow).length;
  const actions: Action[] = [
    {
      label: 'Add item',
      words: 'new create plus',
      icon: PlusIcon,
      run: add(),
    },
    {
      label: 'Items not counted yet',
      words: 'unchecked bought check stock',
      icon: CircleHelpIcon,
      hint: String(unchecked),
      run: go('/?show=unchecked'),
    },
    ...(low > 0
      ? [
          {
            label: 'Items running low',
            words: 'stock warning buy',
            icon: TriangleAlertIcon,
            hint: String(low),
            run: go('/?show=low'),
          },
        ]
      : []),
  ];
  const pages: Action[] = [
    {
      label: 'All items',
      words: 'home inventory',
      icon: LayoutGridIcon,
      hint: String(items.length),
      run: go('/'),
    },
    {
      label: 'Purchases',
      words: 'orders money spent price year history',
      icon: ReceiptTextIcon,
      run: go('/purchases'),
    },
    ...(showPlaces
      ? [
          {
            label: 'Places',
            words: 'cabinet drawer shelf where',
            icon: MapPinIcon,
            run: go('/places'),
          },
        ]
      : []),
    {
      label: 'Settings',
      words: 'preferences options card size currency store',
      icon: SettingsIcon,
      run: go('/settings'),
    },
    {
      label: 'Edit categories',
      words: 'new category group settings',
      icon: TagIcon,
      run: go('/settings#categories'),
    },
    {
      label: 'Import files',
      words: 'csv zip photos upload settings',
      icon: FileUpIcon,
      run: go('/settings#import'),
    },
    {
      label: 'Export and backup',
      words: 'download zip csv json restore settings',
      icon: ArchiveIcon,
      run: go('/settings#export'),
    },
  ];
  const themes: Action[] = (
    [
      ['light', 'Light theme', SunIcon],
      ['dark', 'Dark theme', MoonIcon],
      ['system', 'Theme of the device', SunMoonIcon],
    ] as const
  ).map(([theme, label, icon]) => ({
    label,
    words: 'appearance colour mode',
    icon,
    run: () => {
      setTheme(theme);
      close();
    },
  }));

  return { actions, pages, themes };
}
