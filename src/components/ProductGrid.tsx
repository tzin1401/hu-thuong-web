'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PRODUCTS, REUSED_SKU, XMAS_SKU, type Product } from '@/lib/catalog';
import { formatVnd } from '@/lib/domain/format';
import { useStock } from '@/lib/client/useStock';
import ProductMedia from './ProductMedia';
import AddToCart from './AddToCart';
import { variantOf } from './JarArt';

const FILTERS = [
  { id: 'all', label: 'Tất cả', test: () => true },
  { id: 'co-ruot', label: 'Có ruột', test: (p: Product) => p.loai === 'co-ruot' || p.loai === 'giang-sinh' },
  { id: 'hu-trong', label: 'Hũ trống', test: (p: Product) => p.loai === 'hu-trong' },
  { id: 'giang-sinh', label: 'Giáng sinh', test: (p: Product) => p.loai === 'giang-sinh' },
];

export function StockBadge({ sku, stock }: { sku: string; stock: ReturnType<typeof useStock> }) {
  if (!stock) return null;
  if (sku === XMAS_SKU) {
    const s = stock[XMAS_SKU];
    return s.con > 0 ? <span className="badge badge-warn">Còn {s.con}/{s.gioi_han} hũ</span> : <span className="badge badge-out">Hết hàng</span>;
  }
  if (sku === REUSED_SKU) {
    const c = stock[REUSED_SKU].con;
    return c > 0 ? <span className="badge badge-warn">Còn {c} hũ</span> : <span className="badge badge-out">Hết hàng</span>;
  }
  return null;
}

export const isOut = (sku: string, stock: ReturnType<typeof useStock>) =>
  !!stock && ((sku === XMAS_SKU && stock[XMAS_SKU].con <= 0) || (sku === REUSED_SKU && stock[REUSED_SKU].con <= 0));

export default function ProductGrid() {
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState<'asc' | 'desc' | ''>('');
  const stock = useStock();
  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)!;
    const out = PRODUCTS.filter(f.test);
    return sort ? [...out].sort((a, b) => (sort === 'asc' ? a.gia - b.gia : b.gia - a.gia)) : out;
  }, [filter, sort]);
  return (
    <div className="stack">
      <div className="row between">
        <div className="chips" role="group" aria-label="Lọc sản phẩm">
          {FILTERS.map((f) => (
            <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
        <label className="row small" style={{ gap: 8 }}>
          <span className="muted">Sắp xếp</span>
          <select className="select" style={{ width: 'auto', minHeight: 40 }} value={sort} onChange={(e) => setSort(e.target.value as 'asc')}>
            <option value="">Mặc định</option>
            <option value="asc">Giá tăng dần</option>
            <option value="desc">Giá giảm dần</option>
          </select>
        </label>
      </div>
      <div className="grid-products">
        {list.map((p) => {
          const out = isOut(p.sku, stock);
          return (
            <article key={p.sku} className={`product-card ${out ? 'out' : ''}`}>
              <Link href={`/san-pham/${p.slug}`} className="media" aria-label={p.ten}>
                <ProductMedia src={p.anh[0]} alt={p.ten} variant={variantOf(p.sku)} />
                <span className="badges">
                  {p.nhan.map((n) => <span key={n} className={`badge ${n === 'Tái sử dụng' ? 'badge-ok' : 'badge-wine'}`}>{n}</span>)}
                  <StockBadge sku={p.sku} stock={stock} />
                </span>
              </Link>
              <div className="body">
                <h3><Link href={`/san-pham/${p.slug}`}>{p.ten}</Link></h3>
                <p className="small muted" style={{ margin: 0 }}>{p.cauNgan}</p>
                <div className="row between" style={{ marginTop: 'auto' }}>
                  <span className="price">{formatVnd(p.gia)}</span>
                  <AddToCart sku={p.sku} from="trang-chu" small disabled={out} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
