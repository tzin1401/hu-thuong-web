// Quy tắc đơn hàng (§4.5.3, Phụ lục D.3, D.5). Chạy ở máy chủ khi tạo đơn; trình duyệt dùng để báo trước.
import { CARD_SKU, HCM, PRODUCT_BY_SKU, XMAS_SKU } from '../catalog.ts';
import { addDays, fmtDayMonth, isDay, vnDate } from './format.ts';
import type { PricedLine } from './pricing.ts';

export type Problem = { code: string; message: string; field?: string };

export const MAX_PER_LINE = 10;
export const MAX_CARDS = 20;
export const MAX_JARS = 10;

export const lineHasMacaron = (l: Pick<PricedLine, 'sku' | 'cauHinh'>) =>
  PRODUCT_BY_SKU[l.sku]?.chiHcm === true || (l.cauHinh?.includes('macaron') ?? false);
export const hasMacaron = (lines: Pick<PricedLine, 'sku' | 'cauHinh'>[]) => lines.some(lineHasMacaron);
export const jarCount = (lines: Pick<PricedLine, 'sku' | 'soLuong'>[]) =>
  lines.filter((l) => l.sku !== CARD_SKU).reduce((s, l) => s + l.soLuong, 0);

export const MSG = {
  macaron: 'Macaron chỉ dùng được 3 ngày nên Hũ Thương chỉ giao trong TP.HCM. Bạn có thể đổi sang Hũ Bánh Quy hoặc bỏ phần macaron.',
  xmasCutoff: 'Đã qua hạn nhận đơn Hũ Giáng Sinh giao tới khu vực này (18/12 với tỉnh khác, 21/12 với TP.HCM).',
  xmasSoldOut: 'Hũ Giáng Sinh vừa hết. Giỏ hàng đã được cập nhật.',
  tooManyJars: 'Đơn trên 10 hũ, vui lòng nhắn Fanpage để Hũ Thương sắp lịch.',
  macaronDate: 'Đơn có macaron cần chọn ngày nhận.',
};

export function cartLimitProblems(lines: PricedLine[]): Problem[] {
  const out: Problem[] = [];
  const cards = lines.filter((l) => l.sku === CARD_SKU).reduce((s, l) => s + l.soLuong, 0);
  if (lines.some((l) => l.sku !== CARD_SKU && l.soLuong > MAX_PER_LINE))
    out.push({ code: 'VALIDATION', message: `Mỗi món tối đa ${MAX_PER_LINE} cái.` });
  if (cards > MAX_CARDS) out.push({ code: 'VALIDATION', message: `Mỗi đơn tối đa ${MAX_CARDS} thiệp lẻ.` });
  if (jarCount(lines) > MAX_JARS) out.push({ code: 'VALIDATION', message: MSG.tooManyJars });
  return out;
}

export function deliveryWindow(tinh: string | null | undefined, now: Date) {
  const today = vnDate(now);
  return { min: addDays(today, tinh === HCM ? 2 : 4), max: addDays(today, 30) };
}

export function xmasClosed(tinh: string, now: Date) {
  const h = PRODUCT_BY_SKU[XMAS_SKU].hanChot!;
  return now.getTime() > Date.parse(tinh === HCM ? h.hcm : h.tinh);
}

export function orderProblems(input: {
  lines: PricedLine[];
  tinh: string;
  ngayMuonNhan: string | null;
  now: Date;
}): { errors: Problem[]; warnings: string[] } {
  const { lines, tinh, ngayMuonNhan, now } = input;
  const errors = cartLimitProblems(lines);
  const warnings: string[] = [];
  const macaron = hasMacaron(lines);
  const xmas = lines.some((l) => l.sku === XMAS_SKU);

  if (macaron && tinh !== HCM) errors.push({ code: 'MACARON_CHI_HCM', message: MSG.macaron, field: 'tinh' });
  if (xmas && xmasClosed(tinh, now)) errors.push({ code: 'QUA_HAN_CHOT', message: MSG.xmasCutoff });

  if (!ngayMuonNhan) {
    if (macaron) errors.push({ code: 'VALIDATION', message: MSG.macaronDate, field: 'ngay_muon_nhan' });
  } else if (!isDay(ngayMuonNhan)) {
    errors.push({ code: 'VALIDATION', message: 'Ngày nhận chưa đúng.', field: 'ngay_muon_nhan' });
  } else {
    const w = deliveryWindow(tinh, now);
    if (ngayMuonNhan < w.min)
      errors.push({ code: 'VALIDATION', message: `Ngày nhận sớm nhất là ${fmtDayMonth(w.min)}.`, field: 'ngay_muon_nhan' });
    else if (ngayMuonNhan > w.max)
      errors.push({ code: 'VALIDATION', message: `Ngày nhận muộn nhất là ${fmtDayMonth(w.max)}.`, field: 'ngay_muon_nhan' });
    if (xmas && ngayMuonNhan > PRODUCT_BY_SKU[XMAS_SKU].hanChot!.nhanToiDa)
      warnings.push('Quà sẽ đến sau Giáng sinh.');
  }
  return { errors, warnings };
}
