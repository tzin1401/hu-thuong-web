'use client';
import Link from 'next/link';
import { CARD_SKU } from '@/lib/catalog';
import { quote } from '@/lib/domain/pricing';
import { cartLimitProblems, hasMacaron } from '@/lib/domain/rules';
import { formatVnd } from '@/lib/domain/format';
import { addItem, useStore } from '@/lib/client/store';
import CartLines from './CartLines';

export default function CartPage() {
  const { items, ready } = useStore();
  const q = quote(items);
  const problems = cartLimitProblems(q.lines);
  const hasCard = items.some((i) => i.sku === CARD_SKU);
  if (!ready) return <div className="container section"><span className="spinner" /></div>;
  if (!items.length)
    return (
      <div className="container section center">
        <h1>Giỏ hàng</h1>
        <p className="muted" style={{ margin: '0 auto 24px' }}>Giỏ hàng đang trống.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-ghost" href="/#hu-co-san">Xem hũ có sẵn</Link>
          <Link className="btn" href="/tu-ghep-hu">Tự ghép hũ</Link>
        </div>
      </div>
    );
  return (
    <div className="container checkout" style={{ paddingTop: 32 }}>
      <div className="stack">
        <h1>Giỏ hàng</h1>
        <CartLines items={items} />
        {!hasCard && (
          <div className="card row between">
            <span>Thêm 1 thiệp hạt giống để viết thêm lời nhắn? {formatVnd(15000)}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => addItem(CARD_SKU)}>Thêm</button>
          </div>
        )}
      </div>
      <aside className="card stack">
        <div className="totals">
          <div className="row between"><span>Tạm tính</span><strong>{formatVnd(q.tamTinh)}</strong></div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>Phí giao hàng: tính ở bước đặt hàng (TP.HCM 25.000đ, tỉnh khác 35.000đ)</p>
        {hasMacaron(q.lines) && <div className="notice">Đơn có macaron chỉ giao trong TP.HCM.</div>}
        {problems.map((p) => <div key={p.code} className="notice error" role="alert">{p.message}</div>)}
        {problems.length ? <button className="btn btn-pay btn-block" disabled>Đặt hàng</button>
          : <Link className="btn btn-pay btn-block" href="/dat-hang">Đặt hàng</Link>}
        <Link className="btn-text center" href="/#hu-co-san">Tiếp tục mua</Link>
      </aside>
    </div>
  );
}
