import { ChevronRightIcon, DownloadIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { Page, PageTitle } from '@/components/app/page';
import { GeneralSettings } from '@/components/settings/general';
import { ImportFiles } from '@/components/settings/import-files';
import { OwnCategories } from '@/components/settings/own-categories';
import { RestoreBackup } from '@/components/settings/restore-backup';
import { buttonVariants } from '@/components/ui/button';
import { formatMoney, sumEur } from '@/core/money';
import { plural } from '@/core/types';
import { cn } from '@/lib/utils';
import { getItems } from '@/server/queries';

export const metadata: Metadata = { title: 'Settings' };

const SECTIONS = [
  ['purchases', 'Purchases'],
  ['general', 'General'],
  ['categories', 'Categories'],
  ['import', 'Import'],
  ['export', 'Export'],
  ['restore', 'Restore a backup'],
] as const;

const EXPORTS = [
  [
    'zip',
    'Full backup',
    'ZIP with all data, prices, links and photos. You can restore it here.',
  ],
  [
    'purchases',
    'Purchases',
    'CSV with date, price, currency, euro price, store, order number and link.',
  ],
  ['items', 'Items', 'CSV with every value, count, detail and photo name.'],
  ['json', 'Raw data', 'JSON for scripts, without photos.'],
] as const;

function Section({
  id,
  children,
}: {
  id: (typeof SECTIONS)[number][0];
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6">
      <h2 id={`${id}-title`} className="mb-3 text-base title-type">
        {SECTIONS.find(([s]) => s === id)?.[1]}
      </h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const purchases = getItems().flatMap((i) => i.purchases);
  return (
    <Page>
      <PageTitle title="Settings" />
      {/* Two columns, so a wide screen shows nearly everything at once. */}
      <div className="grid items-start gap-10 min-[1180px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-10">
          <Section id="purchases">
            <Link
              href="/purchases"
              className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-input hover:shadow-sm"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-2xl leading-tight title-type">
                  {formatMoney(sumEur(purchases), 'EUR')}
                </span>
                <span className="block text-sm text-muted-foreground">
                  Spent on {plural(purchases.length, 'purchase')}
                </span>
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold">
                See by year
                <ChevronRightIcon className="size-4" aria-hidden />
              </span>
            </Link>
          </Section>
          <Section id="general">
            <GeneralSettings />
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <Section id="export">
            <ul className="divide-y rounded-xl border bg-card">
              {EXPORTS.map(([kind, name, text]) => (
                <li key={kind} className="flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="text-sm leading-snug text-muted-foreground">
                      {text}
                    </p>
                  </div>
                  <a
                    href={`/api/export/${kind}`}
                    download
                    className={cn(
                      buttonVariants({
                        variant: kind === 'zip' ? 'default' : 'outline',
                      }),
                    )}
                  >
                    <DownloadIcon aria-hidden /> Download
                    <span className="sr-only">{name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Section>
          <Section id="import">
            <ImportFiles />
          </Section>
          <Section id="restore">
            <RestoreBackup />
          </Section>
          <Section id="categories">
            <OwnCategories />
          </Section>
        </div>
      </div>
    </Page>
  );
}
