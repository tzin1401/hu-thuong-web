import { patchReturn } from '@/lib/server/admin';
import { readJson, requireAdmin, route } from '@/lib/server/http';

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  await requireAdmin(req);
  return Response.json(await patchReturn((await params).id, await readJson(req)));
});
