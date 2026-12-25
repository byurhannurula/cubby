'use client';

import { useItems } from '@/components/app/app-data';

import { AddForm } from './add-form';
import { ItemDetail } from './item-detail';
import { usePanel } from './panel-state';
import { SidePanel } from './side-panel';

/** The open item or the add form, over any page. */
export function ItemPanel({ places }: { places: string[] }) {
  const items = useItems();
  const { view, today, close } = usePanel();
  const item =
    view?.kind === 'item' ? items.find((i) => i.id === view.id) : undefined;
  let key: string | null = null;
  let content: React.ReactNode = null;
  if (view?.kind === 'item' && item) {
    key = `item-${item.id}`;
    content = (
      <ItemDetail
        key={`${key}-${view.part}`}
        item={item}
        places={places}
        today={today}
        initialPart={view.part}
      />
    );
  } else if (view?.kind === 'add') {
    key = `add-${view.name}-${view.link}`;
    content = (
      <AddForm
        key={key}
        places={places}
        today={today}
        initialName={view.name}
        initialLink={view.link}
      />
    );
  }
  return (
    <SidePanel panelKey={key} onClose={close}>
      {content}
    </SidePanel>
  );
}
