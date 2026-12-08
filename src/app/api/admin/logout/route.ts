import { ADMIN_COOKIE } from '@/lib/server/admin-auth';
import { route } from '@/lib/server/http';

export const POST = route(async () =>
  Response.json({ ok: true }, { headers: { 'Set-Cookie': `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` } }));
