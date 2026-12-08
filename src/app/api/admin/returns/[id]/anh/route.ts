import { returnPhoto } from '@/lib/server/admin';
import { AppError, requireAdmin, route } from '@/lib/server/http';

// Ảnh khách gửi chỉ quản trị xem được (Phụ lục L.2)
export const GET = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  await requireAdmin(req);
  const p = await returnPhoto((await params).id);
  if (!p) throw new AppError('KHONG_TIM_THAY', 'Không có ảnh.', 404);
  return new Response(new Uint8Array(p.data), {
    headers: { 'Content-Type': p.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
});
