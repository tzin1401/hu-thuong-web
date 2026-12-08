import { ADMIN_COOKIE, ADMIN_TTL_SEC, makeAdminToken, safeEqual } from '@/lib/server/admin-auth';
import { env } from '@/lib/server/env';
import { AppError, clientIp, readJson, route, str } from '@/lib/server/http';
import { countRecent, ipKey, record } from '@/lib/server/rate-limit';

// Sai 5 lần trong 15 phút thì khóa 15 phút (Phụ lục E.2)
export const POST = route(async (req) => {
  const key = ipKey('admin-login', clientIp(req));
  if ((await countRecent(key, 900)) >= 5) throw new AppError('BI_KHOA', 'Thử lại sau 15 phút.', 429);
  const b = await readJson(req);
  if (!safeEqual(str(b.mat_khau), env.adminPassword())) {
    await record(key);
    throw new AppError('SAI_MAT_KHAU', 'Mật khẩu chưa đúng.', 401);
  }
  const token = await makeAdminToken(env.adminSecret());
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return Response.json({ ok: true }, {
    headers: { 'Set-Cookie': `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ADMIN_TTL_SEC}${secure}` },
  });
});
