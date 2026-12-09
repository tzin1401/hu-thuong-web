// Chạy: npm test (node --test, Node ≥ 22.18 chạy thẳng file .ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, normalizeOptions, presetFor, quote, voucherDiscount, configPrice } from './pricing.ts';
import { orderProblems, deliveryWindow } from './rules.ts';
import { normalizePhone, maskPhone } from './phone.ts';
import { crc16, vietQrString, findOrderCode } from './vietqr.ts';
import { applyAction, effectivePay } from './status.ts';
import { formatVnd, vnDate } from './format.ts';
import { MENU } from '../catalog.ts';

const HCM = 'TP. Hồ Chí Minh';
const gl20 = { ma: 'HT-GL-7K2P9Q', kieu: 'tien' as const, giaTri: 20000, giamToiDa: null, donToiThieu: 99000 };

test('ví dụ tổng đơn ở Phụ lục D.2', () => {
  assert.equal(quote([{ sku: 'HT-SP3', soLuong: 1 }], HCM).tong, 150000);
  const q = quote(
    [{ sku: 'HT-TG', cauHinh: ['macaron', 'do-rieng', 'cookie'], soLuong: 1 }, { sku: 'HT-SP1', soLuong: 1 }],
    'Đồng Nai', gl20,
  );
  assert.deepEqual([q.tamTinh, q.giamGia, q.phiGiao, q.tong], [129000, 20000, 35000, 144000]);
  assert.equal(quote([{ sku: 'HT-SP4', soLuong: 1 }], 'TP. Hà Nội').tong, 194000);
  assert.equal(quote([{ sku: 'HT-SP2', soLuong: 2 }], HCM).tong, 163000);
});

test('hũ tự ghép: giữ thứ tự chọn, giới hạn theo sức chứa, gộp món trùng, từ chối cấu hình sai', () => {
  assert.deepEqual(normalizeConfig(['macaron', 'cookie', 'do-rieng']), ['macaron', 'cookie', 'do-rieng']);
  assert.equal(presetFor(['do-rieng', 'macaron', 'cookie'])?.sku, presetFor(['cookie', 'macaron', 'do-rieng'])?.sku);
  assert.deepEqual(normalizeConfig(['cookie', 'cookie']), ['cookie', 'cookie']); // không cố định 3 phần
  assert.deepEqual(normalizeConfig([]), []);
  const four = ['dau-bong-hoa', 'dau-bong-hoa', 'dau-bong-hoa', 'dau-bong-hoa'];
  assert.deepEqual(normalizeConfig(four), four); // 4 × 19% = 76%: vẫn vừa
  assert.equal(normalizeConfig([...four, 'dau-bong-hoa']), null); // 95%: lấn chỗ phụ kiện
  assert.equal(normalizeConfig(['marshmallow', 'marshmallow', 'marshmallow']), null); // 96%
  assert.equal(normalizeConfig(['cookie', 'tra', 'do-rieng']), null);
  assert.equal(normalizeConfig(['cookie', 'constructor', 'do-rieng']), null);
  const q = quote([
    { sku: 'HT-TG', cauHinh: ['macaron', 'cookie', 'do-rieng'], soLuong: 1 },
    { sku: 'HT-TG', cauHinh: ['macaron', 'cookie', 'do-rieng'], soLuong: 2 },
    { sku: 'HT-TG', cauHinh: ['cookie', 'do-rieng', 'macaron'], soLuong: 1 }, // khác thứ tự = hũ khác
    { sku: 'HT-XX', soLuong: 1 },
    { sku: 'HT-SP3', soLuong: 0 },
  ]);
  assert.equal(q.lines.length, 2);
  assert.equal(q.lines[0].soLuong, 3);
  assert.equal(q.lines[0].thanhTien, 342000);
  assert.deepEqual(q.invalid, ['HT-XX', 'HT-SP3']);
  assert.equal(configPrice(['do-rieng', 'do-rieng', 'do-rieng']), 69000);
  assert.equal(configPrice(['macaron', 'macaron', 'macaron']), 144000);
  assert.equal(MENU.length, 5);
});

test('thiệp và phụ kiện: làm sạch dữ liệu, tách dòng theo lời nhắn, không đổi giá', () => {
  assert.equal(normalizeOptions({ thiep: 'hat-giong', loi: '  ', trangTri: [] }), null);
  assert.deepEqual(
    normalizeOptions({ thiep: 'xx', loi: 'Chúc\r\n\n\nmừng\u0007', trangTri: ['sticker-meo', 'la', 'sao-giay', 'sao-giay'] }),
    { thiep: 'hat-giong', loi: 'Chúc\nmừng', trangTri: ['sao-giay', 'sticker-meo'] },
  );
  assert.equal(normalizeOptions({ loi: 'a'.repeat(500) })!.loi.length, 120);
  const o = ['cookie', 'macaron', 'do-rieng'];
  const q = quote([
    { sku: 'HT-TG', cauHinh: o, soLuong: 1, tuyChon: { thiep: 'meo-den', loi: 'Thương mẹ', trangTri: ['no-ruy-bang'] } },
    { sku: 'HT-TG', cauHinh: o, soLuong: 1, tuyChon: { thiep: 'meo-den', loi: 'Thương ba', trangTri: [] } },
    { sku: 'HT-TG', cauHinh: o, soLuong: 2, tuyChon: { thiep: 'meo-den', loi: 'Thương mẹ', trangTri: ['no-ruy-bang'] } },
    { sku: 'HT-SP3', soLuong: 1, tuyChon: { thiep: 'kraft', loi: 'bỏ qua' } },
  ]);
  assert.deepEqual(q.lines.map((l) => l.soLuong), [3, 1, 1]);
  assert.equal(q.lines[0].donGia, 114000);
  assert.equal(q.lines[2].tuyChon, null); // chỉ hũ tự ghép mới có thiệp tùy chọn
});

test('voucher: đơn tối thiểu, phần trăm có trần, không vượt tạm tính', () => {
  assert.equal(voucherDiscount(gl20, 98000), 0);
  assert.equal(voucherDiscount(gl20, 99000), 20000);
  assert.equal(voucherDiscount({ ...gl20, kieu: 'phan_tram', giaTri: 10, giamToiDa: 15000, donToiThieu: 0 }, 300000), 15000);
  assert.equal(voucherDiscount({ ...gl20, giaTri: 500000, donToiThieu: 0 }, 69000), 69000);
});

test('quy tắc: macaron chỉ HCM, hạn chót Giáng sinh, ngày nhận', () => {
  const now = new Date('2026-12-10T10:00:00+07:00');
  const mac = quote([{ sku: 'HT-SP5', soLuong: 1 }]).lines;
  const codes = (r: ReturnType<typeof orderProblems>) => r.errors.map((e) => e.code);
  assert.deepEqual(codes(orderProblems({ lines: mac, tinh: 'TP. Hà Nội', ngayMuonNhan: '2026-12-20', now })), ['MACARON_CHI_HCM']);
  assert.deepEqual(codes(orderProblems({ lines: mac, tinh: HCM, ngayMuonNhan: null, now })), ['VALIDATION']);
  assert.deepEqual(codes(orderProblems({ lines: mac, tinh: HCM, ngayMuonNhan: '2026-12-11', now })), ['VALIDATION']);
  assert.deepEqual(codes(orderProblems({ lines: mac, tinh: HCM, ngayMuonNhan: '2026-12-12', now })), []);

  const xmas = quote([{ sku: 'HT-SP4', soLuong: 1 }]).lines;
  const late = new Date('2026-12-19T08:00:00+07:00');
  assert.deepEqual(codes(orderProblems({ lines: xmas, tinh: 'Đồng Nai', ngayMuonNhan: null, now: late })), ['QUA_HAN_CHOT']);
  assert.deepEqual(codes(orderProblems({ lines: xmas, tinh: HCM, ngayMuonNhan: null, now: late })), []);
  assert.deepEqual(orderProblems({ lines: xmas, tinh: HCM, ngayMuonNhan: '2026-12-26', now }).warnings, ['Quà sẽ đến sau Giáng sinh.']);

  const many = quote([{ sku: 'HT-SP2', soLuong: 6 }, { sku: 'HT-SP3', soLuong: 5 }]).lines;
  assert.ok(orderProblems({ lines: many, tinh: HCM, ngayMuonNhan: null, now }).errors.length > 0);
  assert.deepEqual(deliveryWindow(HCM, now), { min: '2026-12-12', max: '2027-01-09' });
  assert.equal(deliveryWindow('Cà Mau', now).min, '2026-12-14');
});

test('ngày theo giờ Việt Nam', () => {
  assert.equal(vnDate(new Date('2026-12-09T18:30:00Z')), '2026-12-10');
  assert.equal(formatVnd(254000), '254.000đ');
});

test('số điện thoại', () => {
  assert.equal(normalizePhone('+84 901 234 567'), '0901234567');
  assert.equal(normalizePhone('84901234567'), '0901234567');
  assert.equal(normalizePhone('090.123.4567'), '0901234567');
  assert.equal(normalizePhone('0201234567'), null);
  assert.equal(normalizePhone('090123456'), null);
  assert.equal(maskPhone('0901234567'), '090****567');
});

test('VietQR: CRC16 và cấu trúc chuỗi', () => {
  assert.equal(crc16('123456789'), '29B1'); // giá trị kiểm tra chuẩn của CRC-16/CCITT-FALSE
  const s = vietQrString({ bin: '970423', accountNo: '0123456789', amount: 254000, content: 'HT2612090427' });
  assert.ok(s.startsWith('000201010212'));
  assert.ok(s.includes('0010A000000727'));
  assert.ok(s.includes('5406254000'));
  assert.ok(s.includes('62160812HT2612090427'));
  assert.equal(s.slice(-4), crc16(s.slice(0, -4)));
  assert.equal(findOrderCode('MBVCB.123 ht2612090427 chuyen tien'), 'HT2612090427');
  assert.equal(findOrderCode('khong co ma'), null);
});

test('chuyển trạng thái đơn', () => {
  const qr = { phuongThuc: 'qr' as const, tt: 'CHO_DOI_SOAT' as const, don: 'MOI' as const };
  assert.deepEqual(applyAction(qr, 'da_nhan_tien'), { tt: 'DA_THANH_TOAN' });
  assert.equal(applyAction(qr, 'xac_nhan'), null); // chưa nhận tiền thì chưa xác nhận
  assert.deepEqual(applyAction({ ...qr, tt: 'HET_HAN' }, 'da_nhan_tien'), { tt: 'DA_THANH_TOAN' }); // khách chuyển trễ
  assert.equal(applyAction({ ...qr, tt: 'HET_HAN', don: 'DA_HUY' }, 'da_nhan_tien'), null);
  assert.deepEqual(applyAction({ ...qr, tt: 'DA_THANH_TOAN' }, 'xac_nhan'), { don: 'DA_XAC_NHAN' });
  assert.equal(applyAction({ ...qr, don: 'DA_XAC_NHAN' }, 'giao'), null); // không nhảy bước
  assert.equal(applyAction({ ...qr, don: 'DANG_GIAO' }, 'huy'), null);
  const cod = { phuongThuc: 'cod' as const, tt: 'CHUA_THU' as const, don: 'MOI' as const };
  assert.deepEqual(applyAction(cod, 'xac_nhan'), { don: 'DA_XAC_NHAN' });
  assert.equal(applyAction(cod, 'da_thu'), null);
  assert.deepEqual(applyAction({ ...cod, don: 'DA_GIAO' }, 'da_thu'), { tt: 'DA_THU' });
  const now = new Date('2026-12-10T12:00:00Z');
  assert.equal(effectivePay('CHO_THANH_TOAN', '2026-12-10T11:59:00Z', now), 'HET_HAN');
  assert.equal(effectivePay('CHO_DOI_SOAT', '2026-12-10T11:59:00Z', now), 'CHO_DOI_SOAT');
});
