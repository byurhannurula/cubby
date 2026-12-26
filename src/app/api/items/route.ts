import { searchItems } from '@/core/search';
import { addItem, listItem, NewItem, readWrite, respond } from '@/server/api';
import { getItems } from '@/server/queries';

export const GET = (request: Request) =>
  respond(() => {
    const params = new URL(request.url).searchParams;
    const category = params.get('category');
    const found = searchItems(
      getItems().filter((i) => !category || i.category === category),
      params.get('q') ?? '',
    );
    return {
      items: found.items.map(listItem),
      parts: found.parts.map(({ item, part }) => ({
        id: part.id,
        label: part.label,
        quantity: part.quantity,
        itemId: item.id,
        itemName: item.name,
      })),
    };
  });

export const POST = (request: Request) =>
  respond(async () => addItem(await readWrite(request, NewItem)));
