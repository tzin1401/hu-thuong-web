import { NextResponse, type NextRequest } from 'next/server';
import { isAdminRequest } from '@/lib/server/admin-auth';

// Kiểm tra nhanh trước khi vào trang quản trị. Mỗi API admin vẫn tự kiểm tra lại (requireAdmin).
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/admin/login' || pathname === '/api/admin/login') return NextResponse.next();
  if (await isAdminRequest(req)) return NextResponse.next();
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: { code: 'CHUA_DANG_NHAP', message: 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.' } }, { status: 401 });
  }
  return NextResponse.redirect(new URL('/admin/login', req.url));
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
