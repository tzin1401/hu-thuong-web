// Phụ lục D.7: chuẩn hóa số di động Việt Nam 10 số.
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let s = raw.replace(/[\s.\-()]/g, '');
  if (s.startsWith('+84')) s = '0' + s.slice(3);
  else if (s.startsWith('84') && s.length === 11) s = '0' + s.slice(2);
  return /^0(3|5|7|8|9)[0-9]{8}$/.test(s) ? s : null;
}

export const maskPhone = (p: string) => (p.length >= 10 ? `${p.slice(0, 3)}****${p.slice(-3)}` : '****');
