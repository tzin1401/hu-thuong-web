import 'server-only';
import { createHash } from 'node:crypto';
import { db } from './db';

// Không lưu IP thô
export const ipKey = (scope: string, ip: string) =>
  `${scope}:${createHash('sha256').update(ip + (process.env.ADMIN_SECRET ?? '')).digest('hex').slice(0, 16)}`;

export async function countRecent(key: string, windowSec: number) {
  const [{ n }] = await db()`
    select count(*)::int as n from gioi_han where khoa = ${key} and luc > now() - make_interval(secs => ${windowSec})`;
  return n as number;
}

export const record = async (key: string) => { await db()`insert into gioi_han (khoa) values (${key})`; };

// Ghi một lượt và trả false nếu đã chạm giới hạn trong cửa sổ thời gian
export async function allow(key: string, limit: number, windowSec: number) {
  if ((await countRecent(key, windowSec)) >= limit) return false;
  await record(key);
  return true;
}
