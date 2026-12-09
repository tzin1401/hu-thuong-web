import { quote, type ItemInput } from '@/lib/domain/pricing';
import { hasMacaron, MSG, cartLimitProblems } from '@/lib/domain/rules';
import { HCM } from '@/lib/catalog';
import { db } from '@/lib/server/db';
import { findVoucher } from '@/lib/server/orders';
import { readJson, route, str } from '@/lib/server/http';

// Báo giá (Phụ lục E.1). Trình duyệt dùng để hiện tổng tiền và kiểm tra mã giảm giá.
export const POST = route(async (req) => {
  const b = await readJson(req);
  const items: ItemInput[] = (Array.isArray(b.items) ? b.items.slice(0, 30) : []).map((it: Record<string, unknown>) => ({
    sku: str(it?.sku), cauHinh: it?.cau_hinh, tuyChon: it?.tuy_chon, soLuong: Number(it?.so_luong),
  }));
  const tinh = str(b.tinh) || null;
  const base = quote(items, tinh);
  const loi: string[] = cartLimitProblems(base.lines).map((p) => p.message);
  const canh_bao: string[] = [];
  let voucher = null;
  if (str(b.voucher)) {
    const r = await findVoucher(db(), str(b.voucher), base.tamTinh);
    if (r.voucher) voucher = r.voucher;
    else loi.push(r.problem!);
  }
  const q = voucher ? quote(items, tinh, voucher) : base;
  if (hasMacaron(q.lines)) canh_bao.push('Đơn có macaron chỉ giao trong TP.HCM.');
  if (tinh && tinh !== HCM && hasMacaron(q.lines)) loi.push(MSG.macaron);
  return Response.json({
    lines: q.lines.map((l) => ({ sku: l.sku, ten: l.ten, cau_hinh: l.cauHinh, tuy_chon: l.tuyChon, don_gia: l.donGia, so_luong: l.soLuong, thanh_tien: l.thanhTien })),
    invalid: q.invalid, tam_tinh: q.tamTinh, giam_gia: q.giamGia, voucher: voucher?.ma ?? null,
    phi_giao: q.phiGiao, tong: q.tong, canh_bao, loi,
  });
});
