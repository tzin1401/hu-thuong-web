'use client';
// Gọi API JSON; lỗi trả về dạng { error: { code, message, fields } } (Phụ lục E)

export type ApiError = { code: string; message: string; fields?: Record<string, string>; tong?: number; sku?: string; con?: number };

export async function api<T>(url: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; error: ApiError; status: number }> {
  try {
    const r = await fetch(url, body === undefined ? { cache: 'no-store' } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (r.status === 204) return { ok: true, data: undefined as T };
    const j = await r.json().catch(() => null);
    if (r.ok) return { ok: true, data: j as T };
    return { ok: false, status: r.status, error: j?.error ?? { code: 'LOI_MAY_CHU', message: 'Có lỗi xảy ra phía Hũ Thương. Vui lòng thử lại sau ít phút.' } };
  } catch {
    return { ok: false, status: 0, error: { code: 'MANG', message: 'Chưa gửi được. Thông tin của bạn vẫn còn, vui lòng thử lại.' } };
  }
}

export type Quote = {
  lines: { sku: string; ten: string; cau_hinh: string[] | null; tuy_chon: unknown; don_gia: number; so_luong: number; thanh_tien: number }[];
  invalid: unknown[]; tam_tinh: number; giam_gia: number; voucher: string | null; phi_giao: number | null; tong: number;
  canh_bao: string[]; loi: string[];
};

export const toApiItems = (items: { sku: string; cauHinh: string[] | null; tuyChon?: unknown; soLuong: number }[]) =>
  items.map((i) => ({ sku: i.sku, cau_hinh: i.cauHinh ?? undefined, tuy_chon: i.tuyChon ?? undefined, so_luong: i.soLuong }));
