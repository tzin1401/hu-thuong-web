import { exportCsv } from '@/lib/server/admin';
import { requireAdmin, route } from '@/lib/server/http';
import { vnDate } from '@/lib/domain/format';

export const GET = route(async (req) => {
  await requireAdmin(req);
  const loai = new URL(req.url).searchParams.get('loai') ?? '';
  const csv = await exportCsv(loai);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="hu-thuong_${loai}_${vnDate(new Date())}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
