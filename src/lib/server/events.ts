import 'server-only';
import { db } from './db';

// Sự kiện đo lường (§8.1, Phụ lục K.1)
export const EVENT_NAMES = new Set([
  'visit', 'view_item', 'studio_start', 'studio_change', 'budget_select', 'view_3d', 'ar_launch', 'ar_fail',
  'ar_qr_shown', 'add_to_cart', 'begin_checkout', 'checkout_error', 'purchase', 'payment_claimed',
  'payment_confirmed', 'ar_feedback', 'guide_view',
]);

const DEVICES = new Set(['android', 'ios', 'desktop']);
const short = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : null);

export async function insertEvents(body: Record<string, unknown>) {
  const phien = short(body.phien, 64);
  const list = Array.isArray(body.events) ? body.events.slice(0, 20) : [];
  if (!phien) return 0;
  const rows = list
    .map((e) => (e && typeof e === 'object' ? (e as Record<string, unknown>) : {}))
    .filter((e) => typeof e.ten === 'string' && EVENT_NAMES.has(e.ten))
    .map((e) => {
      const data = e.du_lieu && typeof e.du_lieu === 'object' ? e.du_lieu : null;
      const json = data && JSON.stringify(data).length <= 2000 ? data : null;
      return {
        phien, ten: e.ten as string, du_lieu: json,
        nguon: short(body.nguon, 30), duong_dan: short(e.duong_dan ?? body.duong_dan, 200),
        thiet_bi: DEVICES.has(String(body.thiet_bi)) ? String(body.thiet_bi) : null,
      };
    });
  const sql = db();
  for (const r of rows) {
    await sql`insert into events (phien, ten, du_lieu, nguon, duong_dan, thiet_bi)
      values (${r.phien}, ${r.ten}, ${r.du_lieu ? sql.json(r.du_lieu as never) : null}, ${r.nguon}, ${r.duong_dan}, ${r.thiet_bi})`;
  }
  return rows.length;
}

// Sự kiện ghi từ máy chủ (purchase, payment_confirmed); lỗi ở đây không được làm hỏng việc chính
export async function serverEvent(ten: string, du_lieu: Record<string, unknown>, phien?: string | null, nguon?: string | null) {
  try {
    const sql = db();
    await sql`insert into events (phien, ten, du_lieu, nguon) values (${phien ?? 'server'}, ${ten}, ${sql.json(du_lieu as never)}, ${nguon ?? null})`;
  } catch {
    console.error('serverEvent failed', ten);
  }
}
