import { createOrder } from '@/lib/server/orders';
import { AppError, clientIp, readJson, route } from '@/lib/server/http';
import { allow, ipKey } from '@/lib/server/rate-limit';
import { serverEvent } from '@/lib/server/events';

const TOO_FAST = new AppError('QUA_NHIEU_YEU_CAU', 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau ít phút.', 429);

export const POST = route(async (req) => {
  const b = await readJson(req);
  // Chống spam (Phụ lục E.3, L.2): ô ẩn phải rỗng, mở trang ≥ 3 giây, ≤ 5 đơn / 10 phút / IP
  if (b.website) throw new AppError('VALIDATION', 'Vui lòng kiểm tra lại thông tin.');
  const opened = Number(b.t_mo);
  if (!opened || Date.now() - opened < 3000) throw TOO_FAST;
  if (!(await allow(ipKey('order', clientIp(req)), 5, 600))) throw TOO_FAST;

  const r = await createOrder(b);
  await serverEvent('purchase', {
    ma_don: r.ma_don, tong: r.tong, phuong_thuc: b.phuong_thuc, so_hu: r.so_hu, co_tu_ghep: r.co_tu_ghep, da_xem_ar: b.da_xem_ar === true,
  }, typeof b.phien === 'string' ? b.phien : null, typeof b.nguon === 'string' ? b.nguon : null);
  return Response.json({ ma_don: r.ma_don, token: r.token, url: r.url }, { status: 201 });
});
