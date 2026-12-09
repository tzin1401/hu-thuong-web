// Trạng thái thanh toán và đơn hàng (§7.2, Phụ lục D.8, I).

export type PayStatus = 'CHO_THANH_TOAN' | 'CHO_DOI_SOAT' | 'DA_THANH_TOAN' | 'HET_HAN' | 'HOAN_TIEN' | 'CHUA_THU' | 'DA_THU';
export type OrderStatus = 'MOI' | 'DA_XAC_NHAN' | 'DANG_XEP_HU' | 'DANG_GIAO' | 'DA_GIAO' | 'DA_HUY';
export type PayMethod = 'qr' | 'cod';

export const PAY_LABEL: Record<PayStatus, string> = {
  CHO_THANH_TOAN: 'Chờ chuyển khoản',
  CHO_DOI_SOAT: 'Chờ đối soát',
  DA_THANH_TOAN: 'Đã thanh toán',
  HET_HAN: 'Hết hạn',
  HOAN_TIEN: 'Đã hoàn tiền',
  CHUA_THU: 'COD – chưa thu',
  DA_THU: 'COD – đã thu',
};

export const ORDER_LABEL: Record<OrderStatus, string> = {
  MOI: 'Mới',
  DA_XAC_NHAN: 'Đã xác nhận',
  DANG_XEP_HU: 'Đang xếp hũ',
  DANG_GIAO: 'Đang giao',
  DA_GIAO: 'Đã giao',
  DA_HUY: 'Đã hủy',
};

// Dòng thời gian cho khách
export const TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: 'MOI', label: 'Đã đặt' },
  { status: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { status: 'DANG_XEP_HU', label: 'Đang xếp hũ' },
  { status: 'DANG_GIAO', label: 'Đang giao' },
  { status: 'DA_GIAO', label: 'Đã giao' },
];

// Đơn QR quá 24 giờ chưa trả tiền thì coi như hết hạn ngay lúc đọc (cron 03:00 mới ghi hẳn vào DB)
export function effectivePay(tt: PayStatus, hetHanLuc: string | Date | null, now: Date): PayStatus {
  return tt === 'CHO_THANH_TOAN' && hetHanLuc && new Date(hetHanLuc).getTime() < now.getTime() ? 'HET_HAN' : tt;
}

export type OrderState = { phuongThuc: PayMethod; tt: PayStatus; don: OrderStatus };

export type AdminAction =
  | 'da_nhan_tien' | 'chua_nhan_tien' | 'xac_nhan' | 'xep_hu' | 'giao' | 'da_giao' | 'da_thu' | 'huy' | 'hoan_tien';

export const ACTION_LABEL: Record<AdminAction, string> = {
  da_nhan_tien: 'Đã nhận tiền',
  chua_nhan_tien: 'Chưa nhận được',
  xac_nhan: 'Xác nhận đơn',
  xep_hu: 'Bắt đầu xếp hũ',
  giao: 'Đã giao cho Viettel Post',
  da_giao: 'Đã giao',
  da_thu: 'Đã thu tiền',
  huy: 'Hủy đơn',
  hoan_tien: 'Đã hoàn tiền',
};

const BEFORE_SHIPPING: OrderStatus[] = ['MOI', 'DA_XAC_NHAN', 'DANG_XEP_HU'];

// Trạng thái mới sau một thao tác của quản trị; null nếu không được phép (Phụ lục D.8)
export function applyAction(s: OrderState, a: AdminAction): Partial<Pick<OrderState, 'tt' | 'don'>> | null {
  switch (a) {
    case 'da_nhan_tien':
      // Gồm cả HET_HAN: khách chuyển khoản trễ thì quản trị vẫn ghi nhận được tiền đã vào tài khoản
      return s.phuongThuc === 'qr' && (s.tt === 'CHO_THANH_TOAN' || s.tt === 'CHO_DOI_SOAT' || s.tt === 'HET_HAN') && s.don !== 'DA_HUY'
        ? { tt: 'DA_THANH_TOAN' } : null;
    case 'chua_nhan_tien':
      return s.tt === 'CHO_DOI_SOAT' ? { tt: 'CHO_THANH_TOAN' } : null;
    case 'xac_nhan':
      return s.don === 'MOI' && (s.tt === 'DA_THANH_TOAN' || s.phuongThuc === 'cod') ? { don: 'DA_XAC_NHAN' } : null;
    case 'xep_hu':
      return s.don === 'DA_XAC_NHAN' ? { don: 'DANG_XEP_HU' } : null;
    case 'giao':
      return s.don === 'DANG_XEP_HU' ? { don: 'DANG_GIAO' } : null;
    case 'da_giao':
      return s.don === 'DANG_GIAO' ? { don: 'DA_GIAO' } : null;
    case 'da_thu':
      return s.phuongThuc === 'cod' && s.tt === 'CHUA_THU' && s.don === 'DA_GIAO' ? { tt: 'DA_THU' } : null;
    case 'huy':
      return BEFORE_SHIPPING.includes(s.don) ? { don: 'DA_HUY' } : null;
    case 'hoan_tien':
      return s.tt === 'DA_THANH_TOAN' && s.don === 'DA_HUY' ? { tt: 'HOAN_TIEN' } : null;
  }
}

export const allowedActions = (s: OrderState) =>
  (Object.keys(ACTION_LABEL) as AdminAction[]).filter((a) => applyAction(s, a));
