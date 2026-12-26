import { idFrom, PartPatch, patchPart, readWrite, respond } from '@/server/api';

export const PATCH = (
  request: Request,
  { params }: RouteContext<'/api/parts/[id]'>,
) =>
  respond(async () => {
    const id = idFrom((await params).id);
    return patchPart(id, await readWrite(request, PartPatch));
  });
