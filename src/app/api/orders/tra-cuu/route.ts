import { lookupOrder } from '@/lib/server/orders';
import { AppError, clientIp, readJson, route, str } from '@/lib/server/http';
import { allow, ipKey } from '@/lib/server/rate-limit';

export const POST = route(async (req) => {
  // Chặn dò mã đơn + số điện thoại
  if (!(await allow(ipKey('lookup', clientIp(req)), 20, 600)))
    throw new AppError('QUA_NHIEU_YEU_CAU', 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau ít phút.', 429);
  const b = await readJson(req);
  return Response.json(await lookupOrder(str(b.ma_don), str(b.sdt)));
});
