'use client';
// Ghi sự kiện đo lường (§8.1, Phụ lục K.1), gom lại rồi gửi bằng sendBeacon.

export type Device = 'android' | 'ios' | 'desktop';

export function device(): Device {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return 'desktop';
}

export function session() {
  let id = sessionStorage.getItem('ht_phien');
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('ht_phien', id); }
  return id;
}

// Nguồn truy cập lấy từ ?src= lần đầu vào, giữ trong phiên
export function source() {
  return sessionStorage.getItem('ht_src') || 'direct';
}

export function captureSource() {
  if (sessionStorage.getItem('ht_src')) return false;
  const src = new URLSearchParams(location.search).get('src');
  sessionStorage.setItem('ht_src', (src || 'direct').replace(/[^a-z0-9_-]/gi, '').slice(0, 30) || 'direct');
  return true;
}

const queue: { ten: string; du_lieu: Record<string, unknown>; duong_dan: string }[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

export function track(ten: string, du_lieu: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  queue.push({ ten, du_lieu, duong_dan: location.pathname });
  clearTimeout(timer);
  if (queue.length >= 20) flush();
  else timer = setTimeout(flush, 1500);
}

export function flush() {
  if (!queue.length) return;
  const body = JSON.stringify({ phien: session(), nguon: source(), thiet_bi: device(), events: queue.splice(0, 20) });
  if (!navigator.sendBeacon?.('/api/events', body)) {
    fetch('/api/events', { method: 'POST', body, keepalive: true }).catch(() => {});
  }
}
