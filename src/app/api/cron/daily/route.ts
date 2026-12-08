import { dailyJob } from '@/lib/server/admin';
import { safeEqual } from '@/lib/server/admin-auth';
import { env } from '@/lib/server/env';
import { AppError, route } from '@/lib/server/http';

// Vercel Cron gọi lúc 03:00 giờ Việt Nam kèm header Authorization: Bearer CRON_SECRET
export const GET = route(async (req) => {
  const secret = env.cronSecret();
  if (!secret || !safeEqual(req.headers.get('authorization') ?? '', `Bearer ${secret}`))
    throw new AppError('CHUA_DANG_NHAP', 'Không có quyền.', 401);
  return Response.json(await dailyJob());
});
