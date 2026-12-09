'use client';
import Link from 'next/link';
import { CUSTOM_SKU, MENU_BY_CODE, PRODUCT_BY_SKU } from '@/lib/catalog';
import { optionsText, quote } from '@/lib/domain/pricing';
import { formatVnd } from '@/lib/domain/format';
import { maxQty, removeItem, setQty, type CartItem } from '@/lib/client/store';
import JarArt, { variantOf } from './JarArt';

// Danh sách món trong giỏ, dùng ở ngăn kéo và trang giỏ hàng
export default function CartLines({ items, onNavigate }: { items: CartItem[]; onNavigate?: () => void }) {
  return (
    <div>
      {items.map((it) => {
        const line = quote([it]).lines[0];
        if (!line) return null;
        const p = PRODUCT_BY_SKU[it.sku];
        return (
          <div className="line-item" key={it.id}>
            <div className="thumb"><JarArt variant={variantOf(it.sku, it.cauHinh)} className="media-fill" /></div>
            <div className="stack" style={{ gap: 4 }}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  {p ? <Link href={`/san-pham/${p.slug}`} onClick={onNavigate} style={{ textDecoration: 'none', fontWeight: 600 }}>{line.ten}</Link>
                    : <strong>{line.ten}</strong>}
                  {it.cauHinh && (
                    <div className="small muted">{it.cauHinh.map((c, i) => `Ô ${i + 1}: ${MENU_BY_CODE[c].tenNgan}`).join(' · ')}</div>
                  )}
                  {optionsText(line.tuyChon).map((t) => <div key={t} className="small muted">{t}</div>)}
                  {line.tuyChon?.loi && <div className="small card-msg">“{line.tuyChon.loi}”</div>}
                  <div className="small muted">{formatVnd(line.donGia)}</div>
                </div>
                <button className="icon-btn" aria-label={`Xóa ${line.ten}`} onClick={() => removeItem(it.id)}>✕</button>
              </div>
              <div className="row between">
                <div className="stepper" role="group" aria-label="Số lượng">
                  <button onClick={() => setQty(it.id, it.soLuong - 1)} disabled={it.soLuong <= 1} aria-label="Giảm">−</button>
                  <span aria-live="polite">{it.soLuong}</span>
                  <button onClick={() => setQty(it.id, it.soLuong + 1)} disabled={it.soLuong >= maxQty(it.sku)} aria-label="Tăng">+</button>
                </div>
                {it.sku === CUSTOM_SKU && (
                  <Link className="btn-text small" href={`/tu-ghep-hu?o=${it.cauHinh!.join(',')}&sua=${it.id}`} onClick={onNavigate}>Sửa</Link>
                )}
                <span className="price" style={{ fontSize: 16 }}>{formatVnd(line.thanhTien)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
