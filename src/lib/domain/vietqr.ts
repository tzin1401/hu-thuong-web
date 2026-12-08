// Chuỗi VietQR theo chuẩn EMVCo/NAPAS (Phụ lục G.1).
const tlv = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value;

// CRC16-CCITT (đa thức 0x1021, giá trị đầu 0xFFFF)
export function crc16(s: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(s)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function vietQrString(p: { bin: string; accountNo: string; amount: number; content: string }) {
  const beneficiary = tlv('00', 'A000000727') + tlv('01', tlv('00', p.bin) + tlv('01', p.accountNo)) + tlv('02', 'QRIBFTTA');
  const body =
    tlv('00', '01') + tlv('01', '12') + tlv('38', beneficiary) + tlv('53', '704') +
    tlv('54', String(Math.round(p.amount))) + tlv('58', 'VN') + tlv('62', tlv('08', p.content)) + '6304';
  return body + crc16(body);
}

// Tìm mã đơn trong nội dung chuyển khoản (Phụ lục G.3)
export const findOrderCode = (text: string) => text.replace(/\s/g, '').toUpperCase().match(/HT[0-9]{10}/)?.[0] ?? null;
