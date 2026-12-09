import { insertEvents } from '@/lib/server/events';
import { clientIp, route } from '@/lib/server/http';
import { allow, ipKey } from '@/lib/server/rate-limit';

// navigator.sendBeacon gửi chuỗi JSON (tối đa 20 sự kiện mỗi lần)
export const POST = route(async (req) => {
  try {
    // ≤ 60 lần gửi / 10 phút / IP, để không ai làm đầy bảng events
    if (await allow(ipKey('events', clientIp(req)), 60, 600)) await insertEvents(JSON.parse(await req.text()));
  } catch {
    // Sự kiện hỏng thì bỏ qua, không báo lỗi cho trình duyệt
  }
  return new Response(null, { status: 204 });
});
