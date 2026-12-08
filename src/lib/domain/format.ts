// Định dạng tiền và ngày theo Phụ lục A.2. Mọi ngày tính theo giờ Việt Nam.
const TZ = 'Asia/Ho_Chi_Minh';

export const formatVnd = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';

// 'YYYY-MM-DD' của ngày hiện tại ở Việt Nam
export const vnDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);

export function addDays(day: string, n: number) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// 'YYYY-MM-DD' → 'dd/mm' và 'dd/mm/yyyy'
export const fmtDayMonth = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
export const fmtDate = (day: string) => `${fmtDayMonth(day)}/${day.slice(0, 4)}`;

export function fmtDateTime(iso: string | Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false,
  }).formatToParts(new Date(iso));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute} ${p.day}/${p.month}/${p.year}`;
}

export const isDay = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
