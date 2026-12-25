import { cookies } from 'next/headers';

import { Page } from '@/components/app/page';
import { Inventory } from '@/components/items/inventory';

export default async function ItemsPage() {
  const view = (await cookies()).get('view')?.value;
  return (
    <Page>
      <Inventory initialView={view === 'list' ? 'list' : 'grid'} />
    </Page>
  );
}
