'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { quote } from '@/lib/domain/pricing';
import { formatVnd } from '@/lib/domain/format';
import { closeDrawer, useStore } from '@/lib/client/store';
import CartLines from './CartLines';

export default function CartDrawer() {
  const { items, drawer } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [drawer]);
  if (!drawer) return null;
  const q = quote(items);
  return (
    <>
      <div className="overlay" onClick={closeDrawer} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Giỏ hàng" tabIndex={-1} ref={ref}>
        <header className="row between">
          <h2 style={{ margin: 0, fontSize: 26 }}>Giỏ hàng</h2>
          <button className="icon-btn" onClick={closeDrawer} aria-label="Đóng giỏ hàng">✕</button>
        </header>
        <div className="content">
          {items.length ? <CartLines items={items} onNavigate={closeDrawer} /> : (
            <div className="stack center" style={{ paddingTop: 48 }}>
              <p className="muted" style={{ margin: '0 auto' }}>Giỏ hàng đang trống.</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Link className="btn btn-ghost" href="/#hu-co-san" onClick={closeDrawer}>Xem hũ có sẵn</Link>
                <Link className="btn" href="/tu-ghep-hu" onClick={closeDrawer}>Tự ghép hũ</Link>
              </div>
            </div>
          )}
        </div>
        {items.length > 0 && (
          <footer>
            <div className="row between"><span>Tạm tính</span><strong>{formatVnd(q.tamTinh)}</strong></div>
            <p className="small muted" style={{ margin: 0 }}>Phí giao hàng tính ở bước đặt hàng (TP.HCM 25.000đ, tỉnh khác 35.000đ).</p>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <Link className="btn btn-ghost btn-block" href="/gio-hang" onClick={closeDrawer}>Xem giỏ hàng</Link>
              <Link className="btn btn-pay btn-block" href="/dat-hang" onClick={closeDrawer}>Đặt hàng</Link>
            </div>
          </footer>
        )}
      </div>
    </>
  );
}
