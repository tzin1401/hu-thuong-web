// Tính tiền (Phụ lục D.1–D.2). Dùng chung cho trình duyệt (hiện trước) và máy chủ (quyết định).
import {
  BASE_JAR_PRICE, CUSTOM_SKU, HCM, MENU_BY_CODE, PRESET_MATCH, PRODUCT_BY_SKU, SHIPPING_FEE,
} from '../catalog.ts';
import type { MenuCode, Product } from '../catalog.ts';

export type ItemInput = { sku: string; cauHinh?: unknown; soLuong: number };
export type PricedLine = {
  sku: string;
  ten: string;
  cauHinh: MenuCode[] | null;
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

// Đúng 3 ô, mỗi ô là một mã trong menu, sắp theo thứ tự lớp (đáy → miệng)
export function normalizeConfig(o: unknown): MenuCode[] | null {
  if (!Array.isArray(o) || o.length !== 3) return null;
  if (!o.every((c) => typeof c === 'string' && Object.hasOwn(MENU_BY_CODE, c))) return null;
  return [...(o as MenuCode[])].sort((a, b) => MENU_BY_CODE[a].thuTuLop - MENU_BY_CODE[b].thuTuLop);
}

export const configPrice = (o: MenuCode[]) => BASE_JAR_PRICE + o.reduce((s, c) => s + MENU_BY_CODE[c].giaPhan, 0);
export const configName = (o: MenuCode[]) => 'Hũ tự ghép: ' + o.map((c) => MENU_BY_CODE[c].tenNgan).join(' + ');
export const configSku = (o: MenuCode[]) => `${CUSTOM_SKU}-${o.join('-')}`;
export const modelFile = (o: MenuCode[]) => `hu_${o.join('_')}.glb`;
export const lineKey = (sku: string, o: MenuCode[] | null) => (o ? `${sku}:${o.join(',')}` : sku);

export function presetFor(o: MenuCode[]): Product | null {
  const m = PRESET_MATCH.find((x) => x.cauHinh === o.join(','));
  return m ? PRODUCT_BY_SKU[m.sku] : null;
}

function priceLine(sku: string, o: MenuCode[] | null, soLuong: number): PricedLine | null {
  if (sku === CUSTOM_SKU) {
    if (!o) return null;
    const donGia = configPrice(o);
    return { sku, ten: configName(o), cauHinh: o, donGia, soLuong, thanhTien: donGia * soLuong };
  }
  const p = PRODUCT_BY_SKU[sku];
  if (!p) return null;
  return { sku, ten: p.ten, cauHinh: null, donGia: p.gia, soLuong, thanhTien: p.gia * soLuong };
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
    const line = Number.isInteger(it.soLuong) && it.soLuong >= 1 ? priceLine(it.sku, o, it.soLuong) : null;
    if (!line) { invalid.push(String(it.sku)); continue; }
    const key = lineKey(line.sku, line.cauHinh);
    const prev = merged.get(key); // hai hũ cùng 3 ô là cùng một món: gộp số lượng
    if (prev) { prev.soLuong += line.soLuong; prev.thanhTien = prev.donGia * prev.soLuong; }
    else merged.set(key, line);
  }
  const lines = [...merged.values()];
  const tamTinh = lines.reduce((s, l) => s + l.thanhTien, 0);
  const giamGia = voucherDiscount(voucher, tamTinh);
  const phiGiao = shippingFee(tinh);
  return { lines, invalid, tamTinh, giamGia, phiGiao, tong: tamTinh - giamGia + (phiGiao ?? 0) };
}
