import { connection } from 'next/server';

import { AppDataProvider } from '@/components/app/app-data';
import { CommandCenter } from '@/components/command/command-center';
import { BottomNav, Sidebar } from '@/components/app/nav';
import { ItemPanel } from '@/components/items/item-panel';
import { PanelProvider } from '@/components/items/panel-state';
import {
  getCategories,
  getItems,
  getPlaces,
  getSettings,
} from '@/server/queries';

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  // The database exists only at run time, so nothing is prerendered.
  await connection();
  const counts: Record<string, number> = {};
  const items = getItems();
  for (const i of items) counts[i.category] = (counts[i.category] ?? 0) + 1;
  return (
    <AppDataProvider
      value={{
        items,
        categories: getCategories(),
        settings: getSettings(),
      }}
    >
      <PanelProvider>
        <CommandCenter counts={counts}>
          <div className="flex min-h-page">
            <a
              href="#main"
              className="sr-only z-50 rounded-lg bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
              Skip to content
            </a>
            <Sidebar counts={counts} />
            {children}
            <BottomNav counts={counts} />
          </div>
          <ItemPanel places={getPlaces().map((p) => p.name)} />
        </CommandCenter>
      </PanelProvider>
    </AppDataProvider>
  );
}
