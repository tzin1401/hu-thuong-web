import { listOrders } from '@/lib/server/admin';
import { requireAdmin, route } from '@/lib/server/http';

export const GET = route(async (req) => {
  await requireAdmin(req);
  return Response.json(await listOrders(new URL(req.url).searchParams));
});
