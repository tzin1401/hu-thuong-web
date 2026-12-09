'use client';
// Phần chạy ở client có mặt trên mọi trang: thông báo nhỏ, ghi lượt vào web, dải thông báo Giáng sinh.
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/client/store';
import { captureSource, flush, track } from '@/lib/client/track';
import { PRODUCT_BY_SKU, XMAS_SKU } from '@/lib/catalog';

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return <div key={toast.id} className={`toast ${toast.error ? 'error' : ''}`} role="status">{toast.msg}</div>;
}

export function Tracker() {
  useEffect(() => {
    if (captureSource()) track('visit', { referrer: document.referrer.slice(0, 200) });
    const onHide = () => flush();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
    return () => window.removeEventListener('pagehide', onHide);
  }, []);
  return null;
}

export function XmasBanner() {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const h = PRODUCT_BY_SKU[XMAS_SKU].hanChot!;
    setHidden(sessionStorage.getItem('ht_banner') === '1' || Date.now() > Date.parse(h.hcm));
  }, []);
  if (hidden) return null;
  return (
    <div className="banner" role="region" aria-label="Thông báo">
      <span>Hũ Giáng Sinh chỉ 30 hũ · nhận đơn đến 18/12 (tỉnh khác) và 21/12 (TP.HCM).</span>
      <button aria-label="Đóng thông báo" onClick={() => { sessionStorage.setItem('ht_banner', '1'); setHidden(true); }}>✕</button>
    </div>
  );
}
