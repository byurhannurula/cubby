import type { Metadata } from 'next';

import { Page, PageTitle } from '@/components/app/page';
import { PurchaseHistory } from '@/components/settings/purchase-history';

export const metadata: Metadata = { title: 'Purchases' };

export default function PurchasesPage() {
  return (
    <Page>
      <PageTitle
        title="Purchases"
        back={{ href: '/settings', label: 'Settings' }}
      />
      <PurchaseHistory />
    </Page>
  );
}
