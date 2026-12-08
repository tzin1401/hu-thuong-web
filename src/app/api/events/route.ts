import { insertEvents } from '@/lib/server/events';
import { route } from '@/lib/server/http';

// navigator.sendBeacon gửi chuỗi JSON (tối đa 20 sự kiện mỗi lần)
export const POST = route(async (req) => {
  try {
    await insertEvents(JSON.parse(await req.text()));
  } catch {
    // Sự kiện hỏng thì bỏ qua, không báo lỗi cho trình duyệt
  }
  return new Response(null, { status: 204 });
});
