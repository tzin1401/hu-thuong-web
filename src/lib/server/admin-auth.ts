// Cookie quản trị ký HMAC bằng Web Crypto (Phụ lục E.2). Dùng được trong proxy.ts và route handler.
export const ADMIN_COOKIE = 'ht_admin';
export const ADMIN_TTL_SEC = 12 * 3600;

const enc = new TextEncoder();

async function sign(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function makeAdminToken(secret: string) {
  const exp = String(Math.floor(Date.now() / 1000) + ADMIN_TTL_SEC);
  return `${exp}.${await sign(secret, exp)}`;
}

export async function verifyAdminToken(secret: string | undefined, token: string | undefined) {
  if (!secret || !token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) * 1000 < Date.now()) return false;
  return safeEqual(sig, await sign(secret, exp));
}

export function readCookie(req: Request, name: string) {
  const raw = req.headers.get('cookie') ?? '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) {
      try { return decodeURIComponent(v.join('=')); } catch { return undefined; } // cookie hỏng = chưa đăng nhập, không làm sập proxy
    }
  }
  return undefined;
}

export const isAdminRequest = (req: Request) => verifyAdminToken(process.env.ADMIN_SECRET, readCookie(req, ADMIN_COOKIE));
