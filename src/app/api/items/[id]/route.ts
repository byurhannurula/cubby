import {
  getItem,
  idFrom,
  ItemPatch,
  patchItem,
  readWrite,
  respond,
} from '@/server/api';

type Context = RouteContext<'/api/items/[id]'>;

export const GET = (_: Request, { params }: Context) =>
  respond(async () => getItem(idFrom((await params).id)));

export const PATCH = (request: Request, { params }: Context) =>
  respond(async () => {
    const id = idFrom((await params).id);
    return patchItem(id, await readWrite(request, ItemPatch));
  });
