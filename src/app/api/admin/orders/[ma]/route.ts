import { getOrderAdmin, patchOrder } from '@/lib/server/admin';
import { readJson, requireAdmin, route } from '@/lib/server/http';

type Ctx = { params: Promise<{ ma: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  return Response.json(await getOrderAdmin((await params).ma));
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  return Response.json(await patchOrder((await params).ma, await readJson(req)));
});
