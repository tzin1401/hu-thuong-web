import 'server-only';
import { randomBytes, randomInt } from 'node:crypto';
import QRCode from 'qrcode';
import type { ISql as Sql } from 'postgres'; // chung cho pool và transaction
import { DAILY_JAR_CAP, PRODUCT_BY_SKU, QR_HOLD_HOURS, REUSED_SKU, XMAS_SKU } from '@/lib/catalog';
import { quote, type ItemInput, type PricedLine, type TuyChon, type Voucher } from '@/lib/domain/pricing';
import { hasMacaron, jarCount, MSG, orderProblems } from '@/lib/domain/rules';
import { normalizePhone, maskPhone } from '@/lib/domain/phone';
import { PROVINCES } from '@/lib/domain/provinces';
import { vietQrString } from '@/lib/domain/vietqr';
import { effectivePay, type OrderStatus, type PayStatus } from '@/lib/domain/status';
import { fmtDayMonth, formatVnd, isDay, vnDate } from '@/lib/domain/format';
import { db } from './db';
import { env } from './env';
import { safeEqual } from './admin-auth';
import { AppError, notFound, str } from './http';

export const ORDER_CODE_RE = /^HT\d{10}$/;

// Mã đơn HT + yyMMdd + 4 số (Phụ lục D.7)
const makeOrderCode = (now: Date) => 'HT' + vnDate(now).slice(2).replace(/-/g, '') + String(randomInt(0, 10000)).padStart(4, '0');

// ---------- Voucher ----------

export async function findVoucher(sql: Sql, rawCode: string, tamTinh: number, now = new Date()) {
  const code = rawCode.trim().toUpperCase();
  const [row] = await sql`
    select v.*, (select count(*)::int from don_hieu_luc d where d.ma_giam_gia = v.ma) as da_dung
    from vouchers v where v.ma = ${code}`;
  if (!row || (row.het_han && new Date(row.het_han) < now)) return { problem: 'Mã không đúng hoặc đã hết hạn.' };
  if (row.da_dung >= row.so_lan_toi_da) return { problem: 'Mã này đã được dùng.' };
  if (tamTinh < row.don_toi_thieu)
    return { problem: `Mã áp dụng cho đơn từ ${formatVnd(row.don_toi_thieu)}. Bạn cần thêm ${formatVnd(row.don_toi_thieu - tamTinh)}.` };
  const v: Voucher = { ma: row.ma, kieu: row.kieu, giaTri: row.gia_tri, giamToiDa: row.giam_toi_da, donToiThieu: row.don_toi_thieu };
  return { voucher: v };
}

// ---------- Tồn kho ----------

async function heldQty(sql: Sql, sku: string) {
  const [{ n }] = await sql`
    select coalesce(sum(oi.so_luong), 0)::int as n
    from order_items oi join don_hieu_luc d on d.ma_don = oi.ma_don where oi.sku = ${sku}`;
  return n as number;
}

async function reusedAvailable(sql: Sql) {
  const [{ n }] = await sql`select coalesce(sum(so_hu_dat), 0)::int as n from jar_returns where trang_thai = 'DAT'`;
  return Math.max(0, (n as number) - (await heldQty(sql, REUSED_SKU)));
}

export async function getStock() {
  const sql = db();
  const xmasLimit = PRODUCT_BY_SKU[XMAS_SKU].gioiHan!;
  const [xmasHeld, ts, full] = await Promise.all([
    heldQty(sql, XMAS_SKU),
    reusedAvailable(sql),
    sql`select ngay_muon_nhan::text as d from don_hieu_luc
        where ngay_muon_nhan >= (now() at time zone 'Asia/Ho_Chi_Minh')::date
        group by ngay_muon_nhan having sum(so_hu) >= ${DAILY_JAR_CAP}`,
  ]);
  return {
    [XMAS_SKU]: { con: Math.max(0, xmasLimit - xmasHeld), gioi_han: xmasLimit },
    [REUSED_SKU]: { con: ts },
    ngay_kin: full.map((r) => r.d as string),
  };
}

async function assertStock(sql: Sql, lines: PricedLine[]) {
  const need = (sku: string) => lines.filter((l) => l.sku === sku).reduce((s, l) => s + l.soLuong, 0);
  const xmas = need(XMAS_SKU);
  if (xmas) {
    const con = PRODUCT_BY_SKU[XMAS_SKU].gioiHan! - (await heldQty(sql, XMAS_SKU));
    if (xmas > con) throw new AppError('HET_HANG', MSG.xmasSoldOut, 409, undefined, { sku: XMAS_SKU, con: Math.max(0, con) });
  }
  const ts = need(REUSED_SKU);
  if (ts) {
    const con = await reusedAvailable(sql);
    if (ts > con)
      throw new AppError('HET_HANG', con ? `Hũ trống tái sử dụng chỉ còn ${con} hũ.` : 'Hũ trống tái sử dụng đã hết.', 409, undefined, { sku: REUSED_SKU, con });
  }
}

// ---------- Kiểm tra dữ liệu đặt hàng (§4.5) ----------

type Checkout = {
  ten: string; sdt: string; email: string | null;
  giaoCho: 'toi' | 'nguoi_nhan'; tenNguoiNhan: string | null; sdtNguoiNhan: string | null;
  tinh: string; phuongXa: string; soNhaDuong: string; ngay: string | null; ghiChu: string | null;
  items: ItemInput[]; voucher: string; phuongThuc: 'qr' | 'cod';
  nguon: string | null; phien: string | null; giaKhachThay: number; daXemAr: boolean;
};

const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

export function parseCheckout(b: Record<string, unknown>): Checkout {
  const f: Record<string, string> = {};
  const khach = obj(b.khach), nn = obj(b.nguoi_nhan), dc = obj(b.dia_chi);
  const ten = str(khach.ten);
  if (ten.length < 2 || ten.length > 50) f.ten = 'Vui lòng nhập họ và tên (2–50 ký tự).';
  const sdt = normalizePhone(khach.sdt);
  if (!sdt) f.sdt = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
  const email = str(khach.email);
  if (email && (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) f.email = 'Email chưa đúng định dạng.';
  const giaoCho = b.giao_cho === 'nguoi_nhan' ? 'nguoi_nhan' : 'toi';
  let tenNguoiNhan: string | null = null, sdtNguoiNhan: string | null = null;
  if (giaoCho === 'nguoi_nhan') {
    tenNguoiNhan = str(nn.ten);
    if (tenNguoiNhan.length < 2 || tenNguoiNhan.length > 50) f.ten_nguoi_nhan = 'Vui lòng nhập họ và tên người nhận (2–50 ký tự).';
    sdtNguoiNhan = normalizePhone(nn.sdt);
    if (!sdtNguoiNhan) f.sdt_nguoi_nhan = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
  }
  const tinh = str(dc.tinh);
  if (!PROVINCES.includes(tinh)) f.tinh = 'Vui lòng chọn tỉnh/thành phố.';
  const phuongXa = str(dc.phuong_xa);
  if (phuongXa.length < 2 || phuongXa.length > 60) f.phuong_xa = 'Vui lòng chọn phường/xã.';
  const soNhaDuong = str(dc.so_nha_duong);
  if (soNhaDuong.length < 5 || soNhaDuong.length > 120) f.so_nha_duong = 'Vui lòng nhập số nhà và tên đường.';
  const ngay = str(b.ngay_muon_nhan) || null;
  if (ngay && !isDay(ngay)) f.ngay_muon_nhan = 'Ngày nhận chưa đúng.';
  const ghiChu = str(b.ghi_chu) || null;
  if (ghiChu && ghiChu.length > 200) f.ghi_chu = 'Ghi chú tối đa 200 ký tự.';
  if (b.dong_y !== true) f.dong_y = 'Vui lòng đồng ý với chính sách để đặt hàng.';
  const phuongThuc = b.phuong_thuc === 'cod' ? 'cod' : b.phuong_thuc === 'qr' ? 'qr' : null;
  if (!phuongThuc) f.phuong_thuc = 'Vui lòng chọn phương thức thanh toán.';
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
  if (!rawItems.length) f.items = 'Giỏ hàng đang trống.';
  if (Object.keys(f).length) throw new AppError('VALIDATION', 'Vui lòng kiểm tra lại thông tin.', 400, f);

  return {
    ten, sdt: sdt!, email: email || null, giaoCho, tenNguoiNhan, sdtNguoiNhan, tinh, phuongXa, soNhaDuong, ngay, ghiChu,
    items: rawItems.map((it) => { const o = obj(it); return { sku: str(o.sku), cauHinh: o.cau_hinh, tuyChon: o.tuy_chon, soLuong: Number(o.so_luong) }; }),
    voucher: str(b.voucher), phuongThuc: phuongThuc!,
    nguon: str(b.nguon).slice(0, 30) || null, phien: str(b.phien).slice(0, 64) || null,
    giaKhachThay: Number(b.gia_khach_thay), daXemAr: b.da_xem_ar === true,
  };
}

const STATUS_OF: Record<string, number> = { MACARON_CHI_HCM: 422, QUA_HAN_CHOT: 409, VALIDATION: 400 };

// ---------- Tạo đơn (Phụ lục E.3) ----------

export async function createOrder(body: Record<string, unknown>, now = new Date()) {
  const c = parseCheckout(body);
  const base = quote(c.items, c.tinh);
  if (base.invalid.length) throw new AppError('GIA_THAY_DOI', 'Giỏ hàng có món không còn bán. Vui lòng xem lại giỏ hàng.', 409, undefined, { tong: base.tong });

  let voucher: Voucher | null = null;
  if (c.voucher) {
    const r = await findVoucher(db(), c.voucher, base.tamTinh, now);
    if (!r.voucher) throw new AppError('VOUCHER_KHONG_HOP_LE', r.problem!, 422, { voucher: r.problem! });
    voucher = r.voucher;
  }
  const q = quote(c.items, c.tinh, voucher);
  if (c.giaKhachThay !== q.tong)
    throw new AppError('GIA_THAY_DOI', 'Giá một số món đã thay đổi. Vui lòng xem lại tổng tiền.', 409, undefined, { tong: q.tong });

  const { errors } = orderProblems({ lines: q.lines, tinh: c.tinh, ngayMuonNhan: c.ngay, now });
  if (errors.length) {
    const first = errors.find((e) => e.code !== 'VALIDATION') ?? errors[0];
    const fields = Object.fromEntries(errors.filter((e) => e.field).map((e) => [e.field!, e.message]));
    throw new AppError(first.code, first.message, STATUS_OF[first.code] ?? 400, fields);
  }

  const soHu = jarCount(q.lines);
  const tt: PayStatus = c.phuongThuc === 'qr' ? 'CHO_THANH_TOAN' : 'CHUA_THU';
  const token = randomBytes(16).toString('hex');

  const ma = await db().begin(async (sql) => {
    // Khóa chung cho mọi lần tạo đơn: hai người đặt cùng lúc không vượt 30 Hũ Giáng Sinh hay 10 hũ/ngày
    await sql`select pg_advisory_xact_lock(4242)`;
    await assertStock(sql, q.lines);
    if (c.ngay && soHu > 0) {
      const [{ n }] = await sql`select coalesce(sum(so_hu), 0)::int as n from don_hieu_luc where ngay_muon_nhan = ${c.ngay}::date`;
      if (n + soHu > DAILY_JAR_CAP) {
        const m = `Ngày ${fmtDayMonth(c.ngay)} đã nhận đủ đơn. Vui lòng chọn ngày khác.`;
        throw new AppError('KIN_LICH', m, 409, { ngay_muon_nhan: m });
      }
    }
    if (voucher) {
      const r = await findVoucher(sql, voucher.ma, q.tamTinh, now);
      if (!r.voucher) throw new AppError('VOUCHER_KHONG_HOP_LE', r.problem!, 422, { voucher: r.problem! });
    }
    const row = {
      token_xem: token, tao_luc: now,
      het_han_luc: c.phuongThuc === 'qr' ? new Date(now.getTime() + QR_HOLD_HOURS * 3600_000) : null,
      ten: c.ten, sdt: c.sdt, email: c.email, giao_cho: c.giaoCho, ten_nguoi_nhan: c.tenNguoiNhan, sdt_nguoi_nhan: c.sdtNguoiNhan,
      tinh: c.tinh, phuong_xa: c.phuongXa, so_nha_duong: c.soNhaDuong, ngay_muon_nhan: c.ngay, ghi_chu: c.ghiChu,
      tam_tinh: q.tamTinh, ma_giam_gia: voucher?.ma ?? null, giam_gia: q.giamGia, phi_giao: q.phiGiao!, tong: q.tong,
      phuong_thuc: c.phuongThuc, trang_thai_tt: tt, trang_thai_don: 'MOI', so_hu: soHu,
      co_macaron: hasMacaron(q.lines), co_tu_ghep: q.lines.some((l) => l.cauHinh), da_xem_ar: c.daXemAr,
      nguon: c.nguon, phien: c.phien,
    };
    for (let i = 0; i < 5; i++) {
      const candidate = makeOrderCode(now);
      const inserted = await sql`insert into orders ${sql({ ma_don: candidate, ...row })} on conflict (ma_don) do nothing returning ma_don`;
      if (!inserted.length) continue;
      for (const l of q.lines) {
        await sql`insert into order_items (ma_don, sku, ten, cau_hinh, tuy_chon, don_gia, so_luong)
          values (${candidate}, ${l.sku}, ${l.ten}, ${l.cauHinh ? sql.json(l.cauHinh) : null}, ${l.tuyChon ? sql.json(l.tuyChon) : null}, ${l.donGia}, ${l.soLuong})`;
      }
      await sql`insert into order_history (ma_don, nguoi, sang, ghi_chu) values (${candidate}, 'khach', ${tt}, 'Đặt hàng')`;
      return candidate;
    }
    throw new Error('ORDER_CODE_COLLISION');
  });

  return { ma_don: ma, token, url: `/don-hang/${ma}?t=${token}`, tong: q.tong, so_hu: soHu, co_tu_ghep: q.lines.some((l) => l.cauHinh) };
}

// ---------- Xem đơn ----------

export type QrInfo =
  | { thieu_cau_hinh: true }
  | { thieu_cau_hinh?: false; chuoi: string; anh: string; ngan_hang: string; so_tk: string; chu_tk: string; so_tien: number; noi_dung: string };

export type OrderView = {
  ma_don: string;
  tao_luc: string;
  het_han_luc: string | null;
  nguoi_nhan: { ten: string; sdt: string };
  dia_chi: string;
  ngay_muon_nhan: string | null;
  items: { sku: string; ten: string; cau_hinh: string[] | null; tuy_chon: TuyChon | null; don_gia: number; so_luong: number }[];
  tam_tinh: number; giam_gia: number; ma_giam_gia: string | null; phi_giao: number; tong: number;
  phuong_thuc: 'qr' | 'cod';
  trang_thai_tt: PayStatus;
  trang_thai_don: OrderStatus;
  ly_do_huy: string | null;
  ma_van_don: string | null;
  chua_nhan_duoc: boolean;
  lich_su: { luc: string; sang: string | null }[];
  qr: QrInfo | null;
};

async function qrFor(ma: string, tong: number): Promise<QrInfo> {
  const bank = env.bank();
  if (!bank) return { thieu_cau_hinh: true };
  const chuoi = vietQrString({ bin: bank.bin, accountNo: bank.accountNo, amount: tong, content: ma });
  const anh = await QRCode.toDataURL(chuoi, { errorCorrectionLevel: 'M', width: 320, margin: 2 });
  return { chuoi, anh, ngan_hang: bank.bankName, so_tk: bank.accountNo, chu_tk: bank.accountName, so_tien: tong, noi_dung: ma };
}

async function view(o: Record<string, any>, opts: { address: boolean; qr: boolean }): Promise<OrderView> {
  const sql = db();
  const [items, hist] = await Promise.all([
    sql`select sku, ten, cau_hinh, tuy_chon, don_gia, so_luong from order_items where ma_don = ${o.ma_don} order by id`,
    sql`select luc, tu, sang from order_history where ma_don = ${o.ma_don} order by luc, id`,
  ]);
  const tt = effectivePay(o.trang_thai_tt, o.het_han_luc, new Date());
  const last = hist.at(-1);
  const toNguoiNhan = o.giao_cho === 'nguoi_nhan';
  return {
    ma_don: o.ma_don,
    tao_luc: new Date(o.tao_luc).toISOString(),
    het_han_luc: o.het_han_luc ? new Date(o.het_han_luc).toISOString() : null,
    nguoi_nhan: { ten: toNguoiNhan ? o.ten_nguoi_nhan : o.ten, sdt: maskPhone(toNguoiNhan ? o.sdt_nguoi_nhan : o.sdt) },
    dia_chi: opts.address ? `${o.so_nha_duong}, ${o.phuong_xa}, ${o.tinh}` : `${o.phuong_xa}, ${o.tinh}`,
    ngay_muon_nhan: o.ngay_muon_nhan,
    // Tra cứu bằng số điện thoại (không có token) thì ẩn lời nhắn trên thiệp
    items: items.map((i) => ({ sku: i.sku, ten: i.ten, cau_hinh: i.cau_hinh, tuy_chon: i.tuy_chon && !opts.address ? { ...i.tuy_chon, loi: '' } : i.tuy_chon, don_gia: i.don_gia, so_luong: i.so_luong })),
    tam_tinh: o.tam_tinh, giam_gia: o.giam_gia, ma_giam_gia: o.ma_giam_gia, phi_giao: o.phi_giao, tong: o.tong,
    phuong_thuc: o.phuong_thuc,
    trang_thai_tt: tt,
    trang_thai_don: o.trang_thai_don,
    ly_do_huy: o.ly_do_huy,
    ma_van_don: o.ma_van_don,
    chua_nhan_duoc: tt === 'CHO_THANH_TOAN' && last?.tu === 'CHO_DOI_SOAT' && last?.sang === 'CHO_THANH_TOAN',
    lich_su: hist.map((h) => ({ luc: new Date(h.luc).toISOString(), sang: h.sang })),
    qr: opts.qr && o.phuong_thuc === 'qr' && (tt === 'CHO_THANH_TOAN' || tt === 'CHO_DOI_SOAT') && o.trang_thai_don !== 'DA_HUY'
      ? await qrFor(o.ma_don, o.tong) : null,
  };
}

async function loadByToken(ma: string, token: string) {
  if (!ORDER_CODE_RE.test(ma) || !token) throw notFound();
  const [o] = await db()`select * from orders where ma_don = ${ma}`;
  if (!o || !safeEqual(o.token_xem, token)) throw notFound();
  return o;
}

export const getOrderForCustomer = async (ma: string, token: string) =>
  view(await loadByToken(ma, token), { address: true, qr: true });

export async function lookupOrder(maRaw: string, sdtRaw: string) {
  const ma = maRaw.trim().toUpperCase();
  const sdt = normalizePhone(sdtRaw);
  if (!ORDER_CODE_RE.test(ma) || !sdt) throw notFound();
  const [o] = await db()`select * from orders where ma_don = ${ma} and sdt = ${sdt}`;
  if (!o) throw notFound();
  return view(o, { address: false, qr: false });
}

// Khách bấm "Tôi đã chuyển khoản"
export async function claimTransfer(ma: string, token: string) {
  await loadByToken(ma, token);
  const updated = await db().begin(async (sql) => {
    const r = await sql`
      update orders set trang_thai_tt = 'CHO_DOI_SOAT'
      where ma_don = ${ma} and trang_thai_tt = 'CHO_THANH_TOAN' and het_han_luc > now() and trang_thai_don <> 'DA_HUY'
      returning ma_don`;
    if (r.length) await sql`insert into order_history (ma_don, nguoi, tu, sang) values (${ma}, 'khach', 'CHO_THANH_TOAN', 'CHO_DOI_SOAT')`;
    return r.length > 0;
  });
  if (!updated) throw new AppError('TRANG_THAI_KHONG_HOP_LE', 'Đơn không còn ở trạng thái chờ chuyển khoản.', 409);
  return { trang_thai_tt: 'CHO_DOI_SOAT' as const };
}
