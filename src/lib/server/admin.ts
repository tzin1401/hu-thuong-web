import 'server-only';
import { randomInt, randomBytes } from 'node:crypto';
import { CARD_BY_CODE, DECOR_BY_CODE, MENU_BY_CODE, PRODUCT_BY_SKU, QR_HOLD_HOURS, XMAS_SKU, type MenuCode } from '@/lib/catalog';
import type { TuyChon } from '@/lib/domain/pricing';
import { ACTION_LABEL, allowedActions, applyAction, effectivePay, type AdminAction } from '@/lib/domain/status';
import { addDays, isDay, vnDate } from '@/lib/domain/format';
import { normalizePhone } from '@/lib/domain/phone';
import { db } from './db';
import { AppError, str } from './http';
import { getStock } from './orders';
import { serverEvent } from './events';
import { toCsv } from './csv';

const stateOf = (o: Record<string, any>) => ({
  phuongThuc: o.phuong_thuc,
  tt: effectivePay(o.trang_thai_tt, o.het_han_luc, new Date()),
  don: o.trang_thai_don,
});

// ---------- Đơn hàng ----------

export async function listOrders(p: URLSearchParams) {
  const sql = db();
  const tt = str(p.get('tt')), don = str(p.get('trang_thai')), q = str(p.get('q'));
  const tu = str(p.get('tu')), den = str(p.get('den'));
  const rows = await sql`
    select ma_don, tao_luc, ten, sdt, tinh, ngay_muon_nhan, so_hu, tong, phuong_thuc, trang_thai_tt, trang_thai_don,
           het_han_luc, nguon, co_macaron, la_don_thu_nghiem
    from orders
    where true
      ${tt ? sql`and trang_thai_tt = ${tt}` : sql``}
      ${don ? sql`and trang_thai_don = ${don}` : sql``}
      ${p.get('macaron') === '1' ? sql`and co_macaron` : sql``}
      ${p.get('thu_nghiem') === '1' ? sql`and la_don_thu_nghiem` : sql``}
      ${tu ? sql`and ngay_muon_nhan >= ${tu}::date` : sql``}
      ${den ? sql`and ngay_muon_nhan <= ${den}::date` : sql``}
      ${q ? sql`and (ma_don ilike ${'%' + q + '%'} or ten ilike ${'%' + q + '%'} or sdt like ${'%' + (normalizePhone(q) ?? q) + '%'})` : sql``}
    order by tao_luc desc limit 300`;
  return rows.map((o) => ({ ...o, trang_thai_tt: effectivePay(o.trang_thai_tt, o.het_han_luc, new Date()) }));
}

export async function getOrderAdmin(ma: string) {
  const sql = db();
  const [o] = await sql`select * from orders where ma_don = ${ma}`;
  if (!o) throw new AppError('KHONG_TIM_THAY', 'Không tìm thấy đơn.', 404);
  const [items, lich_su] = await Promise.all([
    sql`select sku, ten, cau_hinh, tuy_chon, don_gia, so_luong from order_items where ma_don = ${ma} order by id`,
    sql`select luc, nguoi, tu, sang, ghi_chu from order_history where ma_don = ${ma} order by luc, id`,
  ]);
  const { token_xem, ...rest } = o;
  void token_xem;
  const state = stateOf(o);
  return {
    ...rest, trang_thai_tt: state.tt, items, lich_su,
    hanh_dong: allowedActions(state).map((a) => ({ ma: a, nhan: ACTION_LABEL[a] })),
  };
}

export async function patchOrder(ma: string, b: Record<string, unknown>) {
  const action = str(b.hanh_dong);
  const note = str(b.ghi_chu).slice(0, 500) || null;
  await db().begin(async (sql) => {
    const [o] = await sql`select * from orders where ma_don = ${ma} for update`;
    if (!o) throw new AppError('KHONG_TIM_THAY', 'Không tìm thấy đơn.', 404);

    if (action === 'danh_dau_thu_nghiem') {
      await sql`update orders set la_don_thu_nghiem = not la_don_thu_nghiem where ma_don = ${ma}`;
      await sql`insert into order_history (ma_don, nguoi, ghi_chu) values (${ma}, 'quan_tri', ${o.la_don_thu_nghiem ? 'Bỏ đánh dấu đơn thử nghiệm' : 'Đánh dấu đơn thử nghiệm'})`;
      return;
    }
    if (action === 'ghi_chu') {
      if (!note) throw new AppError('VALIDATION', 'Vui lòng nhập ghi chú.');
      await sql`insert into order_history (ma_don, nguoi, ghi_chu) values (${ma}, 'quan_tri', ${note})`;
      return;
    }
    if (!(action in ACTION_LABEL)) throw new AppError('VALIDATION', 'Thao tác không hợp lệ.');
    const state = stateOf(o);
    const next = applyAction(state, action as AdminAction);
    if (!next) throw new AppError('TRANG_THAI_KHONG_HOP_LE', 'Đơn đang ở trạng thái không cho phép thao tác này. Tải lại trang.', 409);

    const maVanDon = str(b.ma_van_don).slice(0, 40);
    if (action === 'giao' && !maVanDon) throw new AppError('VALIDATION', 'Vui lòng nhập mã vận đơn Viettel Post.', 400, { ma_van_don: 'Bắt buộc' });
    if (action === 'huy' && !note) throw new AppError('VALIDATION', 'Vui lòng ghi lý do hủy.', 400, { ghi_chu: 'Bắt buộc' });

    const tt = next.tt ?? state.tt;
    const don = next.don ?? o.trang_thai_don;
    const done = don === 'DA_GIAO' || don === 'DA_HUY';
    await sql`
      update orders set trang_thai_tt = ${tt}, trang_thai_don = ${don},
        ma_van_don = ${action === 'giao' ? maVanDon : o.ma_van_don},
        ly_do_huy = ${action === 'huy' ? note : o.ly_do_huy},
        xong_luc = ${done ? sql`now()` : sql`xong_luc`},
        -- Trả về chờ chuyển khoản thì gia hạn giữ đơn, để đơn không hết hạn ngay và khách còn bấm lại được
        het_han_luc = ${action === 'chua_nhan_tien' ? sql`greatest(het_han_luc, now() + make_interval(hours => ${QR_HOLD_HOURS}))` : sql`het_han_luc`}
      where ma_don = ${ma}`;
    const tu = next.tt ? state.tt : o.trang_thai_don;
    const sang = next.tt ?? next.don!;
    await sql`insert into order_history (ma_don, nguoi, tu, sang, ghi_chu)
      values (${ma}, 'quan_tri', ${tu}, ${sang}, ${note ?? (action === 'giao' ? `Mã vận đơn ${maVanDon}` : null)})`;
    if (action === 'da_nhan_tien') {
      const minutes = Math.round((Date.now() - new Date(o.tao_luc).getTime()) / 60000);
      await serverEvent('payment_confirmed', { ma_don: ma, phut_tu_luc_tao: minutes }, o.phien, o.nguon);
    }
  });
  return getOrderAdmin(ma);
}

// ---------- Tổng quan, lịch xếp hũ ----------

export async function summary() {
  const sql = db();
  const today = vnDate(new Date());
  const [counts] = await sql`
    select
      (select count(*)::int from orders where (tao_luc at time zone 'Asia/Ho_Chi_Minh')::date = ${today}::date) as don_moi_hom_nay,
      (select count(*)::int from orders where trang_thai_tt = 'CHO_DOI_SOAT') as cho_doi_soat,
      (select coalesce(sum(tong), 0)::int from orders where trang_thai_tt in ('DA_THANH_TOAN', 'DA_THU') and not la_don_thu_nghiem) as doanh_thu`;
  const days = await sql`
    select ngay_muon_nhan as ngay, sum(so_hu)::int as so_hu, bool_or(co_macaron) as co_macaron
    from don_hieu_luc where ngay_muon_nhan between ${today}::date and ${addDays(today, 6)}::date group by 1 order by 1`;
  const feedback = await sql`
    select coalesce(thiet_bi, 'khac') as thiet_bi, count(*)::int as n,
      round(avg(diem_huu_ich), 2)::float as huu_ich, round(avg(diem_tu_tin), 2)::float as tu_tin,
      round(avg(diem_de_dung), 2)::float as de_dung
    from ar_feedback group by 1 order by 2 desc`;
  const stock = await getStock();
  return { ...counts, hu_7_ngay: days, giang_sinh: stock[XMAS_SKU], tai_su_dung: stock['HT-TS'], gop_y_ar: feedback };
}

export async function calendar(tu: string, den: string) {
  const sql = db();
  const orders = await sql`
    select ma_don, ngay_muon_nhan as ngay, so_hu, co_macaron, ten, trang_thai_don, trang_thai_tt
    from don_hieu_luc where ngay_muon_nhan between ${tu}::date and ${den}::date order by ngay_muon_nhan, tao_luc`;
  const items = orders.length
    ? await sql`select ma_don, sku, cau_hinh, tuy_chon, so_luong from order_items where ma_don = any(${orders.map((o) => o.ma_don as string)}::text[])`
    : [];
  // Tổng phần ruột cần chuẩn bị theo ngày để đi mua (Phụ lục I)
  const portions: Record<string, Record<string, number>> = {};
  for (const it of items) {
    const day = orders.find((o) => o.ma_don === it.ma_don)!.ngay as string;
    const p = (portions[day] ??= {});
    if (it.cau_hinh) for (const c of it.cau_hinh as MenuCode[]) if (c !== 'do-rieng') p[MENU_BY_CODE[c].tenNgan] = (p[MENU_BY_CODE[c].tenNgan] ?? 0) + it.so_luong;
    if (!it.cau_hinh) p[PRODUCT_BY_SKU[it.sku]?.ten ?? it.sku] = (p[PRODUCT_BY_SKU[it.sku]?.ten ?? it.sku] ?? 0) + it.so_luong;
    // Phụ kiện tặng kèm và kiểu thiệp cũng cần chuẩn bị
    const tc = it.tuy_chon as TuyChon | null;
    if (tc) for (const name of [...tc.trangTri.map((d) => DECOR_BY_CODE[d]?.ten ?? d), `Thiệp ${CARD_BY_CODE[tc.thiep]?.ten ?? tc.thiep}`])
      p[name] = (p[name] ?? 0) + it.so_luong;
  }
  return { orders, portions };
}

// ---------- Gửi lại hũ ----------

const VOUCHER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ O, 0, I, 1 cho dễ đọc
const voucherCode = () => 'HT-GL-' + Array.from({ length: 6 }, () => VOUCHER_ALPHABET[randomInt(VOUCHER_ALPHABET.length)]).join('');
export const RETURN_VOUCHER_DAYS = 60; // Phụ lục O câu 6: tạm dùng 60 ngày

export async function listReturns() {
  const sql = db();
  const rows = await sql`
    select r.id, r.tao_luc, r.ten, r.sdt, r.so_hu, r.cach_gui, r.ghi_chu, r.trang_thai, r.so_hu_dat, (r.anh is not null) as co_anh,
      coalesce((select json_agg(v.ma order by v.ma) from vouchers v where v.return_id = r.id), '[]') as vouchers
    from jar_returns r order by r.tao_luc desc limit 300`;
  return { rows, stock: (await getStock())['HT-TS'] };
}

export async function patchReturn(id: string, b: Record<string, unknown>) {
  const action = str(b.hanh_dong);
  return db().begin(async (sql) => {
    const [r] = await sql`select * from jar_returns where id = ${id} for update`;
    if (!r) throw new AppError('KHONG_TIM_THAY', 'Không tìm thấy yêu cầu.', 404);
    if (action === 'da_nhan' && r.trang_thai === 'MOI') {
      await sql`update jar_returns set trang_thai = 'DA_NHAN' where id = ${id}`;
      return { codes: [] };
    }
    if ((action === 'dat' || action === 'khong_dat') && (r.trang_thai === 'MOI' || r.trang_thai === 'DA_NHAN')) {
      const dat = action === 'dat' ? Math.trunc(Number(b.so_hu_dat)) : 0;
      if (action === 'dat' && !(dat >= 1 && dat <= r.so_hu)) throw new AppError('VALIDATION', `Số hũ đạt phải từ 1 đến ${r.so_hu}.`);
      await sql`update jar_returns set trang_thai = ${action === 'dat' ? 'DAT' : 'KHONG_DAT'}, so_hu_dat = ${dat}, xu_ly_luc = now() where id = ${id}`;
      const codes: string[] = [];
      for (let i = 0; i < dat; i++) {
        const code = voucherCode();
        await sql`insert into vouchers (ma, kieu, gia_tri, don_toi_thieu, so_lan_toi_da, nguon, return_id, het_han)
          values (${code}, 'tien', 20000, 99000, 1, 'gui-lai-hu', ${id}, now() + make_interval(days => ${RETURN_VOUCHER_DAYS}))`;
        codes.push(code);
      }
      return { codes };
    }
    throw new AppError('TRANG_THAI_KHONG_HOP_LE', 'Yêu cầu đang ở trạng thái không cho phép thao tác này.', 409);
  });
}

export async function returnPhoto(id: string) {
  const [r] = await db()`select anh, anh_loai from jar_returns where id = ${id} and anh is not null`;
  return r ? { data: r.anh as Buffer, type: r.anh_loai as string } : null;
}

export const newReturnId = () => randomBytes(8).toString('hex');

// ---------- Mã giảm giá ----------

export async function listVouchers() {
  return db()`
    select v.ma, v.kieu, v.gia_tri, v.giam_toi_da, v.don_toi_thieu, v.so_lan_toi_da, v.nguon, v.tao_luc, v.het_han,
      (select count(*)::int from don_hieu_luc d where d.ma_giam_gia = v.ma) as da_dung
    from vouchers v order by v.tao_luc desc limit 500`;
}

export async function createVoucher(b: Record<string, unknown>) {
  const ma = str(b.ma).toUpperCase();
  const kieu = b.kieu === 'phan_tram' ? 'phan_tram' : 'tien';
  const giaTri = Math.trunc(Number(b.gia_tri));
  const giamToiDa = b.giam_toi_da ? Math.trunc(Number(b.giam_toi_da)) : null;
  const donToiThieu = Math.trunc(Number(b.don_toi_thieu ?? 0)) || 0;
  const soLan = Math.trunc(Number(b.so_lan_toi_da ?? 1)) || 1;
  const hetHan = str(b.het_han) || null;
  if (hetHan && !isDay(hetHan)) throw new AppError('VALIDATION', 'Ngày hết hạn chưa đúng.');
  if (!/^[A-Z0-9-]{4,30}$/.test(ma)) throw new AppError('VALIDATION', 'Mã gồm 4–30 ký tự chữ hoa, số hoặc dấu gạch.');
  if (!(giaTri > 0) || (kieu === 'phan_tram' && giaTri > 100)) throw new AppError('VALIDATION', 'Giá trị giảm không hợp lệ.');
  const r = await db()`
    insert into vouchers (ma, kieu, gia_tri, giam_toi_da, don_toi_thieu, so_lan_toi_da, nguon, het_han)
    values (${ma}, ${kieu}, ${giaTri}, ${giamToiDa}, ${donToiThieu}, ${soLan}, 'khuyen-mai', ${hetHan ? hetHan + 'T23:59:59+07:00' : null})
    on conflict (ma) do nothing returning ma`;
  if (!r.length) throw new AppError('VALIDATION', 'Mã này đã tồn tại.');
  return { ma };
}

// ---------- Xuất CSV (Phụ lục I): không có tên, số điện thoại, địa chỉ ----------

export async function exportCsv(loai: string) {
  const sql = db();
  switch (loai) {
    case 'orders':
      return toCsv(await sql`select ma_don, tao_luc, tinh, ngay_muon_nhan, so_hu, tam_tinh, giam_gia, phi_giao, tong, phuong_thuc,
        trang_thai_tt, trang_thai_don, nguon, co_macaron, co_tu_ghep, da_xem_ar, la_don_thu_nghiem from orders order by tao_luc`,
      ['ma_don', 'tao_luc', 'tinh', 'ngay_muon_nhan', 'so_hu', 'tam_tinh', 'giam_gia', 'phi_giao', 'tong', 'phuong_thuc', 'trang_thai_tt', 'trang_thai_don', 'nguon', 'co_macaron', 'co_tu_ghep', 'da_xem_ar', 'la_don_thu_nghiem']);
    case 'order_items':
      return toCsv(await sql`select ma_don, sku, ten, cau_hinh->>0 as o1, cau_hinh->>1 as o2, cau_hinh->>2 as o3, don_gia, so_luong from order_items order by id`,
        ['ma_don', 'sku', 'ten', 'o1', 'o2', 'o3', 'don_gia', 'so_luong']);
    case 'feedback':
      return toCsv(await sql`select tao_luc, thiet_bi, diem_huu_ich, diem_tu_tin, diem_de_dung, gop_y, cau_hinh, da_xem_ar from ar_feedback order by id`,
        ['tao_luc', 'thiet_bi', 'diem_huu_ich', 'diem_tu_tin', 'diem_de_dung', 'gop_y', 'cau_hinh', 'da_xem_ar']);
    case 'events':
      return toCsv(await sql`select luc, phien, ten, nguon, thiet_bi, duong_dan, du_lieu from events order by id`,
        ['luc', 'phien', 'ten', 'nguon', 'thiet_bi', 'duong_dan', 'du_lieu']);
    case 'returns':
      return toCsv(await sql`select tao_luc, so_hu, cach_gui, trang_thai, so_hu_dat from jar_returns order by tao_luc`,
        ['tao_luc', 'so_hu', 'cach_gui', 'trang_thai', 'so_hu_dat']);
    case 'vouchers':
      return toCsv(await listVouchers(), ['ma', 'nguon', 'kieu', 'gia_tri', 'da_dung', 'so_lan_toi_da', 'tao_luc', 'het_han']);
  }
  throw new AppError('VALIDATION', 'Loại dữ liệu không hợp lệ.');
}

// ---------- Cron hằng ngày (Phụ lục D.5, F) ----------

export async function dailyJob() {
  const sql = db();
  const expired = await sql`
    with x as (
      update orders set trang_thai_tt = 'HET_HAN'
      where trang_thai_tt = 'CHO_THANH_TOAN' and het_han_luc < now() returning ma_don)
    insert into order_history (ma_don, nguoi, tu, sang, ghi_chu)
    select ma_don, 'he_thong', 'CHO_THANH_TOAN', 'HET_HAN', 'Quá 24 giờ chưa thanh toán' from x returning ma_don`;
  const scrubbed = await sql`
    update orders set ten = '(đã xóa)', sdt = '(đã xóa)', email = null, ten_nguoi_nhan = null, sdt_nguoi_nhan = null,
      so_nha_duong = '(đã xóa)', phuong_xa = '(đã xóa)', ghi_chu = null, xoa_ca_nhan_luc = now()
    where xoa_ca_nhan_luc is null
      and (xong_luc < now() - interval '30 days'
        -- Đơn QR hết hạn không có xong_luc (vẫn MOI): tính 30 ngày từ lúc hết hạn
        or (trang_thai_tt = 'HET_HAN' and het_han_luc < now() - interval '30 days'))
    returning ma_don`;
  // Lời nhắn trên thiệp cũng là dữ liệu cá nhân
  if (scrubbed.length)
    await sql`update order_items set tuy_chon = jsonb_set(tuy_chon, '{loi}', '""')
      where tuy_chon ? 'loi' and ma_don = any(${scrubbed.map((r) => r.ma_don as string)}::text[])`;
  await sql`
    update jar_returns set ten = '(đã xóa)', sdt = '(đã xóa)', anh = null, anh_loai = null, ghi_chu = null, xoa_ca_nhan_luc = now()
    where xoa_ca_nhan_luc is null and xu_ly_luc < now() - interval '30 days'`;
  await sql`delete from gioi_han where luc < now() - interval '1 day'`;
  return { het_han: expired.length, xoa_ca_nhan: scrubbed.length };
}
