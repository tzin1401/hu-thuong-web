import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { CARD_SKU, FOOD_INFO_MISSING, JAR_SIZE_TEXT, PRODUCTS, PRODUCT_BY_SLUG, SHIPPING_FEE } from '@/lib/catalog';
import { formatVnd } from '@/lib/domain/format';
import AddToCart from '@/components/AddToCart';
import Gallery from '@/components/Gallery';
import ProductCard3D from '@/components/ProductCard3D';
import { ProductStock, TrackView } from '@/components/ProductClient';
import { variantOf } from '@/components/JarArt';

// Cả trang phụ thuộc slug và đã dựng sẵn bằng generateStaticParams, nên chặn điều hướng là chấp nhận được
export const instant = false;

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = PRODUCT_BY_SLUG[(await params).slug];
  if (!p) return {};
  return {
    title: `${p.ten} – ${formatVnd(p.gia)}`,
    description: p.moTa.slice(0, 160),
    openGraph: { title: p.ten, description: p.cauNgan, images: [p.anh[0]] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = PRODUCT_BY_SLUG[(await params).slug];
  if (!p) notFound();
  const others = PRODUCTS.filter((x) => x.sku !== p.sku && x.sku !== CARD_SKU).slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.ten, sku: p.sku, description: p.moTa,
    image: p.anh, brand: { '@type': 'Brand', name: 'Hũ Thương' },
    offers: { '@type': 'Offer', price: p.gia, priceCurrency: 'VND', availability: 'https://schema.org/InStock' },
  };
  return (
    <div className="container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackView sku={p.sku} />
      <nav className="small muted" style={{ paddingTop: 16 }} aria-label="Đường dẫn">
        <Link href="/">Trang chủ</Link> / <Link href="/#hu-co-san">Hũ có sẵn</Link> / {p.ten}
      </nav>
      <div className="pdp">
        <div className="stack">
          <Gallery images={p.anh} alt={p.ten} variant={variantOf(p.sku)} />
          {p.model && <ProductCard3D model={p.model} cauHinh={p.loai === 'giang-sinh' ? null : p.cauHinhGanNhat} name={p.ten} />}
        </div>
        <div className="stack">
          <div className="row">
            {p.nhan.map((n) => <span key={n} className={`badge ${n === 'Tái sử dụng' ? 'badge-ok' : 'badge-wine'}`}>{n}</span>)}
            {p.chiWeb && <span className="badge">Chỉ bán trên website</span>}
            <ProductStock sku={p.sku} />
          </div>
          <h1 style={{ marginBottom: 0 }}>{p.ten}</h1>
          <div className="row"><span className="price">{formatVnd(p.gia)}</span><span className="small muted">Mã: {p.sku}</span></div>
          <p>{p.moTa}</p>
          <div className="row">
            <ProductStock sku={p.sku} render="add" />
            <AddToCart sku={p.sku} from="san-pham" buyNow />
          </div>
          {p.cauHinhGanNhat && (
            <Link className="btn-text" href={`/tu-ghep-hu?o=${p.cauHinhGanNhat.join(',')}`}>Tự ghép từ mẫu này →</Link>
          )}

          <div>
            <details className="acc" open>
              <summary>Trong hũ có gì</summary>
              <dl className="kv">{p.thanhPhan.map((t) => <Fragment key={t.mon}><dt>{t.mon}</dt><dd>{t.soLuong}</dd></Fragment>)}</dl>
            </details>
            {p.coHu && (
              <details className="acc">
                <summary>Kích thước</summary>
                <p>{JAR_SIZE_TEXT} Hũ rửa được bằng nước nóng.</p>
              </details>
            )}
            {(p.loai === 'co-ruot' || p.loai === 'giang-sinh') && (
              <details className="acc">
                <summary>Thông tin thực phẩm</summary>
                <p><strong>Thành phần, chất gây dị ứng, hạn dùng:</strong> {FOOD_INFO_MISSING}</p>
                {p.chiHcm && <p>Dùng trong 3 ngày ở nơi khô thoáng, 5 ngày nếu để ngăn mát. Chỉ giao trong TP.HCM.</p>}
                <p className="small muted">Thông tin chép từ nhãn nhà cung cấp. Nếu bạn dị ứng thực phẩm, hãy hỏi Hũ Thương trước khi đặt.</p>
              </details>
            )}
            {p.sku === 'HT-TS' && (
              <details className="acc" open>
                <summary>Lưu ý</summary>
                <p>Hũ đã qua sử dụng, đã làm sạch và kiểm tra; không dùng để đựng đồ ăn.</p>
              </details>
            )}
            <details className="acc">
              <summary>Thiệp hạt giống</summary>
              <p>Hạt chia, hướng dương và sao nhái. Số ngày nảy mầm theo thông tin của nơi bán hạt (đang cập nhật); Hũ Thương chưa thử nghiệm thực tế. <Link href="/huong-dan">Xem cách gieo thiệp</Link>.</p>
            </details>
            <details className="acc">
              <summary>Giao hàng</summary>
              <p>Viettel Post. TP.HCM {formatVnd(SHIPPING_FEE.hcm)}, tỉnh khác {formatVnd(SHIPPING_FEE.tinh)}. Hũ Thương xếp hũ 1–2 ngày, Viettel Post giao khoảng 1 ngày trong TP.HCM, 2–4 ngày với tỉnh khác (dự kiến). <Link href="/chinh-sach/giao-hang">Chính sách giao hàng</Link>.</p>
            </details>
            {(p.linkShopee || p.linkTiktokShop) && (
              <details className="acc">
                <summary>Cũng có trên</summary>
                <div className="row">
                  {p.linkShopee && <a className="btn btn-ghost btn-sm" href={p.linkShopee} target="_blank" rel="noopener noreferrer">Shopee</a>}
                  {p.linkTiktokShop && <a className="btn btn-ghost btn-sm" href={p.linkTiktokShop} target="_blank" rel="noopener noreferrer">TikTok Shop</a>}
                </div>
              </details>
            )}
          </div>

          {p.sku !== CARD_SKU && (
            <div className="card row between">
              <span>Thêm thiệp hạt giống {formatVnd(15000)} để viết thêm lời nhắn?</span>
              <AddToCart sku={CARD_SKU} from="san-pham" small />
            </div>
          )}
        </div>
      </div>

      <section className="section" aria-labelledby="goi-y">
        <h2 id="goi-y">Có thể bạn thích</h2>
        <div className="grid-products">
          {others.map((o) => (
            <Link key={o.sku} href={`/san-pham/${o.slug}`} className="product-card" style={{ textDecoration: 'none' }}>
              <div className="body"><strong>{o.ten}</strong><span className="small muted">{o.cauNgan}</span><span className="price">{formatVnd(o.gia)}</span></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
