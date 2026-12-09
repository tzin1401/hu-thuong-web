'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { openDrawer, useStore } from '@/lib/client/store';

const NAV = [
  { href: '/#hu-co-san', label: 'Hũ có sẵn' },
  { href: '/tu-ghep-hu', label: 'Tự ghép & AR' },
  { href: '/huong-dan', label: 'Hướng dẫn' },
  { href: '/gui-lai-hu', label: 'Gửi lại hũ' },
];

export default function Header() {
  const { items, bump } = useStore();
  const count = items.reduce((s, i) => s + i.soLuong, 0);
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`site-header ${solid || open ? 'solid' : ''}`}>
      <div className="container bar">
        <div>
          <button className="icon-btn menu-toggle" aria-expanded={open} aria-controls="nav-mobile" onClick={() => setOpen(!open)}>
            {open ? 'ĐÓNG' : 'MENU'}
          </button>
          <nav className="nav-desktop" aria-label="Chính">
            {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          </nav>
        </div>
        <Link href="/" className="brand" aria-label="Hũ Thương – trang chủ">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-640.webp" alt="" width={732} height={411} />
        </Link>
        <button className="icon-btn cart-btn" onClick={openDrawer} aria-label={`Giỏ hàng, ${count} sản phẩm`}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
          </svg>
          {count > 0 && <span key={bump} className="cart-count bump">{count}</span>}
        </button>
      </div>
      {open && (
        <nav id="nav-mobile" className="nav-mobile" aria-label="Chính">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)}>{n.label}</Link>)}
        </nav>
      )}
    </header>
  );
}
