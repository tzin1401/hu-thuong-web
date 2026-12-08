import { createVoucher, listVouchers } from '@/lib/server/admin';
import { readJson, requireAdmin, route } from '@/lib/server/http';

export const GET = route(async (req) => {
  await requireAdmin(req);
  return Response.json(await listVouchers());
});

export const POST = route(async (req) => {
  await requireAdmin(req);
  return Response.json(await createVoucher(await readJson(req)), { status: 201 });
});
