import { unstable_rethrow } from 'next/navigation';
import 'server-only';
import { isAdminRequest } from './admin-auth';

// Lỗi có mã theo Phụ lục E: { error: { code, message, fields } }
export class AppError extends Error {
  code: string;
  status: number;
  fields?: Record<string, string>;
  extra?: Record<string, unknown>;
  constructor(code: string, message: string, status = 400, fields?: Record<string, string>, extra?: Record<string, unknown>) {
    super(message);
    this.code = code;
    this.status = status;
    this.fields = fields;
    this.extra = extra;
  }
}

export const notFound = () => new AppError('KHONG_TIM_THAY', 'Không tìm thấy đơn hàng. Kiểm tra lại mã đơn và số điện thoại.', 404);

export function errorResponse(e: unknown) {
  if (e instanceof AppError) {
    return Response.json({ error: { code: e.code, message: e.message, fields: e.fields, ...e.extra } }, { status: e.status });
  }
  // Không ghi chi tiết lỗi DB ra log vì có thể chứa dữ liệu khách
  const err = e as { code?: string; name?: string };
  console.error('API error', err?.code ?? err?.name ?? 'unknown');
  return Response.json(
    { error: { code: 'LOI_MAY_CHU', message: 'Có lỗi xảy ra phía Hũ Thương. Vui lòng thử lại sau ít phút.' } },
    { status: 500 },
  );
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

// Bọc route handler: bắt lỗi, và với request ghi dữ liệu thì kiểm tra Origin (chống CSRF)
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      if (req.method !== 'GET') checkOrigin(req);
      return await fn(req, ctx);
    } catch (e) {
      unstable_rethrow(e); // lỗi nội bộ của Next (ví dụ đánh dấu route động lúc build) phải để Next tự xử lý
      return errorResponse(e);
    }
  };
}

function checkOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return; // không phải trình duyệt (cron, webhook) – các route đó tự xác thực
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (new URL(origin).host !== host) throw new AppError('SAI_NGUON', 'Yêu cầu không hợp lệ.', 403);
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw new AppError('VALIDATION', 'Dữ liệu gửi lên không đúng.');
}

// proxy.ts đã chặn /api/admin, nhưng mỗi route vẫn tự kiểm tra lại
export async function requireAdmin(req: Request) {
  if (!(await isAdminRequest(req))) throw new AppError('CHUA_DANG_NHAP', 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.', 401);
}

export const clientIp =(req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
