import 'server-only';
import postgres, { type Sql } from 'postgres';
import { env } from './env';

const g = globalThis as { __huSql?: Sql };

// Supabase: dùng chuỗi kết nối "Transaction pooler" (cổng 6543). Pooler này không hỗ trợ prepared
// statement nên tắt prepare; max_pipeline 1 tránh treo với Supavisor bản cũ (README postgres.js).
export function db(): Sql {
  return (g.__huSql ??= postgres(env.databaseUrl(), {
    prepare: false,
    max: 5,
    max_pipeline: 1,
    idle_timeout: 20,
    query_timeout: 15000,
    // Cột date (ngày muốn nhận) giữ dạng 'YYYY-MM-DD', không đổi sang Date để khỏi lệch múi giờ
    types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  }));
}
