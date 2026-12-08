import { calendar } from '@/lib/server/admin';
import { addDays, isDay, vnDate } from '@/lib/domain/format';
import { requireAdmin, route } from '@/lib/server/http';

export const GET = route(async (req) => {
  await requireAdmin(req);
  const p = new URL(req.url).searchParams;
  const tu = isDay(p.get('tu')) ? p.get('tu')! : vnDate(new Date());
  const den = isDay(p.get('den')) ? p.get('den')! : addDays(tu, 13);
  return Response.json({ tu, den, ...(await calendar(tu, den)) });
});
