// Tính tiền (Phụ lục D.1–D.2). Dùng chung cho trình duyệt (hiện trước) và máy chủ (quyết định).
import {
  BASE_JAR_PRICE, CARD_BY_CODE, JAR_CAPACITY, CARD_MSG_MAX, CUSTOM_SKU, DECOR, DECOR_BY_CODE, HCM, MENU_BY_CODE, PRESET_MATCH, PRODUCT_BY_SKU, SHIPPING_FEE,
} from '../catalog.ts';
import type { CardStyle, DecorCode, MenuCode, Product } from '../catalog.ts';

export type ItemInput = { sku: string; cauHinh?: unknown; tuyChon?: unknown; soLuong: number };
// Thiệp và phụ kiện của hũ tự ghép (không đổi giá). Lưu nguyên dạng này trong giỏ, API và order_items.tuy_chon
export type TuyChon = { thiep: CardStyle; loi: string; trangTri: DecorCode[] };
export type PricedLine = {
  sku: string;
  ten: string;
  cauHinh: MenuCode[] | null;
  tuyChon: TuyChon | null;
  donGia: number;
  soLuong: number;
  thanhTien: number;
};
export type Voucher = {
  ma: string;
  kieu: 'tien' | 'phan_tram';
  giaTri: number;
  giamToiDa: number | null;
  donToiThieu: number;
};

// Danh sách phần món theo thứ tự bỏ vào (phần tử 0 = đáy, chọn trước nằm dưới), vì người gói xếp hũ theo đúng thứ tự này.
// Số phần không cố định: hợp lệ khi tổng thể tích không vượt sức chứa (chừa chỗ cho phụ kiện).
export const fillOf = (o: MenuCode[]) => o.reduce((s, c) => s + MENU_BY_CODE[c].theTich, 0);
export const fits = (o: MenuCode[]) => fillOf(o) <= JAR_CAPACITY + 1e-9;
export function normalizeConfig(o: unknown): MenuCode[] | null {
  if (!Array.isArray(o) || o.length > 12) return null;
  if (!o.every((c) => typeof c === 'string' && Object.hasOwn(MENU_BY_CODE, c))) return null;
  return fits(o as MenuCode[]) ? [...(o as MenuCode[])] : null;
}
// Cùng thành phần, không kể thứ tự: để so với bộ có sẵn và chọn file .glb dựng sẵn
const byLayer = (o: MenuCode[]) => [...o].sort((a, b) => MENU_BY_CODE[a].thuTuLop - MENU_BY_CODE[b].thuTuLop);

// Dữ liệu từ trình duyệt: kiểu thiệp lạ về mặc định, bỏ ký tự điều khiển, cắt độ dài, phụ kiện lạ bị bỏ.
// Trả null khi đúng mặc định (thiệp mộc, không lời nhắn, không phụ kiện) để giỏ cũ vẫn gộp được.
export function normalizeOptions(v: unknown): TuyChon | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  const thiep = typeof r.thiep === 'string' && Object.hasOwn(CARD_BY_CODE, r.thiep) ? (r.thiep as CardStyle) : 'hat-giong';
  const loi = typeof r.loi === 'string'
    ? r.loi.replace(/\r/g, '').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{2,}/g, '\n').trim().slice(0, CARD_MSG_MAX).trim()
    : '';
  const picked = Array.isArray(r.trangTri) ? r.trangTri : [];
  const trangTri = DECOR.map((d) => d.ma).filter((m) => picked.includes(m)); // thứ tự cố định, không trùng
  if (thiep === 'hat-giong' && !loi && !trangTri.length) return null;
  return { thiep, loi, trangTri };
}

// Dòng chữ mô tả thiệp và phụ kiện cho giỏ, trang đơn, quản trị
export const optionsText = (tc: TuyChon | null | undefined) => !tc ? [] : [
  `Thiệp: ${CARD_BY_CODE[tc.thiep]?.ten ?? tc.thiep}`,
  ...(tc.trangTri.length ? [`Tặng kèm: ${tc.trangTri.map((d) => DECOR_BY_CODE[d]?.ten ?? d).join(', ')}`] : []),
];

export const configPrice = (o: MenuCode[]) => BASE_JAR_PRICE + o.reduce((s, c) => s + MENU_BY_CODE[c].giaPhan, 0);
export const configName = (o: MenuCode[]) => 'Hũ tự ghép: ' + o.map((c) => MENU_BY_CODE[c].tenNgan).join(' + ');
export const configSku = (o: MenuCode[]) => `${CUSTOM_SKU}-${o.join('-')}`;
// File .glb dựng sẵn chỉ có cho tổ hợp 3 phần: lấy 3 phần đầu (thiếu thì bù ô đồ riêng). Chỉ dùng cho AR Android không có WebXR.
export const modelFile = (o: MenuCode[]) =>
  `hu_${byLayer([...o, 'do-rieng', 'do-rieng', 'do-rieng'].slice(0, 3) as MenuCode[]).join('_')}.glb`;
export const lineKey = (sku: string, o: MenuCode[] | null, tc: TuyChon | null = null) =>
  (o ? `${sku}:${o.join(',')}` : sku) + (tc ? `|${tc.thiep}|${tc.trangTri.join(',')}|${tc.loi}` : '');

export function presetFor(o: MenuCode[]): Product | null {
  const m = PRESET_MATCH.find((x) => x.cauHinh === byLayer(o).join(','));
  return m ? PRODUCT_BY_SKU[m.sku] : null;
}

function priceLine(sku: string, o: MenuCode[] | null, tc: TuyChon | null, soLuong: number): PricedLine | null {
  if (sku === CUSTOM_SKU) {
    if (!o) return null;
    const donGia = configPrice(o);
    return { sku, ten: configName(o), cauHinh: o, tuyChon: tc, donGia, soLuong, thanhTien: donGia * soLuong };
  }
  const p = PRODUCT_BY_SKU[sku];
  if (!p) return null;
  return { sku, ten: p.ten, cauHinh: null, tuyChon: null, donGia: p.gia, soLuong, thanhTien: p.gia * soLuong };
}

export const shippingFee = (tinh?: string | null) =>
  !tinh ? null : tinh === HCM ? SHIPPING_FEE.hcm : SHIPPING_FEE.tinh;

export function voucherDiscount(v: Voucher | null | undefined, tamTinh: number) {
  if (!v || tamTinh < v.donToiThieu) return 0;
  const raw = v.kieu === 'tien' ? v.giaTri : Math.round((tamTinh * v.giaTri) / 100);
  return Math.min(raw, v.giamToiDa ?? raw, tamTinh);
}

export type Quote = {
  lines: PricedLine[];
  invalid: string[]; // sku không hợp lệ hoặc cấu hình sai
  tamTinh: number;
  giamGia: number;
  phiGiao: number | null; // null khi chưa chọn tỉnh
  tong: number;
};

export function quote(items: ItemInput[], tinh?: string | null, voucher?: Voucher | null): Quote {
  const merged = new Map<string, PricedLine>();
  const invalid: string[] = [];
  for (const it of items) {
    const o = it.sku === CUSTOM_SKU ? normalizeConfig(it.cauHinh) : null;
    const tc = it.sku === CUSTOM_SKU ? normalizeOptions(it.tuyChon) : null;
    const line = Number.isInteger(it.soLuong) && it.soLuong >= 1 ? priceLine(it.sku, o, tc, it.soLuong) : null;
    if (!line) { invalid.push(String(it.sku)); continue; }
    const key = lineKey(line.sku, line.cauHinh, line.tuyChon);
    const prev = merged.get(key); // hai hũ cùng các phần theo cùng thứ tự, cùng thiệp và phụ kiện là cùng một món: gộp số lượng
    if (prev) { prev.soLuong += line.soLuong; prev.thanhTien = prev.donGia * prev.soLuong; }
    else merged.set(key, line);
  }
  const lines = [...merged.values()];
  const tamTinh = lines.reduce((s, l) => s + l.thanhTien, 0);
  const giamGia = voucherDiscount(voucher, tamTinh);
  const phiGiao = shippingFee(tinh);
  return { lines, invalid, tamTinh, giamGia, phiGiao, tong: tamTinh - giamGia + (phiGiao ?? 0) };
}
