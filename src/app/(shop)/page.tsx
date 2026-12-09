import Link from 'next/link';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import JarArt from '@/components/JarArt';
import ProductGrid from '@/components/ProductGrid';
import { PRODUCT_BY_SKU, SOCIAL, TIKTOK_VIDEOS } from '@/lib/catalog';

const AR_VIDEO = '/videos/ar-dat-hu-len-ban.mp4';
const tiktokId = (url: string) => url.match(/video\/(\d+)/)?.[1];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Hũ Thương',
  slogan: 'Made to be loved twice.',
  url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
};

export default function Home() {
  const hasArVideo = existsSync(join(process.cwd(), 'public', AR_VIDEO));
  const shops = [['Shopee', SOCIAL.shopee], ['TikTok Shop', SOCIAL.tiktokShop]].filter(([, u]) => u);
  const socials = [['TikTok', SOCIAL.tiktok], ['Facebook', SOCIAL.facebook], ['Instagram', SOCIAL.instagram]].filter(([, u]) => u);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="hero" aria-labelledby="hero-title">
        <div>
          <h1 id="hero-title" className="display">Hũ Thương</h1>
          <p className="slogan" style={{ margin: '0 auto 8px' }}>Made to be loved twice.</p>
          <div className="jar-float"><JarArt variant={['cookie', 'macaron', 'do-rieng']} title="Hũ quà Hũ Thương" /></div>
          <div className="jar-shadow" aria-hidden />
          <p style={{ margin: '20px auto' }}>Hũ quà tự tay gói, kèm thiệp hạt giống. Dùng hết quà thì gieo thiệp, chiếc hũ thành chậu cây.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link className="btn" href="/tu-ghep-hu">Tự ghép hũ của bạn</Link>
            <Link className="btn btn-ghost" href="#hu-co-san">Xem hũ có sẵn</Link>
          </div>
        </div>
      </section>

      <section className="section container" aria-labelledby="vong-doi">
        <h2 id="vong-doi" className="center">Một chiếc hũ, hai lần được thương</h2>
        <div className="steps" style={{ marginTop: 32 }}>
          {[
            { art: ['cookie', 'macaron', 'do-rieng'] as const, t: 'Mở hũ, đọc thiệp.', d: 'Lời nhắn viết tay của người tặng nằm trong tấm thiệp hạt giống.' },
            { art: ['cookie', 'cookie', 'cookie'] as const, t: 'Thưởng thức phần quà.', d: 'Bánh quy, macaron, kẹo, hoặc món đồ riêng người tặng tự bỏ vào.' },
            { art: 'plant' as const, t: 'Gieo thiệp, hũ thành chậu cây.', d: 'Cho viên đất nén vào hũ, gieo tấm thiệp, tưới nước và chờ mầm lên.' },
          ].map((s, i) => (
            <div key={i} className="card reveal stack">
              <div className="row" style={{ gap: 16, flexWrap: 'nowrap' }}>
                <span className="step-num">{i + 1}</span>
                <div style={{ width: 90, flexShrink: 0 }}><JarArt variant={typeof s.art === 'string' ? s.art : [...s.art]} /></div>
              </div>
              <p style={{ margin: 0 }}><strong>{s.t}</strong> {s.d}</p>
            </div>
          ))}
        </div>
        <p className="center" style={{ margin: '24px auto 0' }}><Link className="btn btn-ghost" href="/huong-dan">Xem cách gieo thiệp</Link></p>
      </section>

      <section id="hu-co-san" className="section container" aria-labelledby="hu-co-san-title" style={{ scrollMarginTop: 64 }}>
        <h2 id="hu-co-san-title">Hũ có sẵn</h2>
        <p className="muted">Gói sẵn, chỉ cần viết thiệp và trao tay.</p>
        <ProductGrid />
      </section>

      <section className="section container" aria-labelledby="tu-ghep-title">
        <div className="split">
          <div className="card" style={{ padding: 0, overflow: 'hidden', aspectRatio: '4 / 3', position: 'relative' }}>
            {hasArVideo ? (
              <video className="media-fill" src={AR_VIDEO} autoPlay muted loop playsInline aria-label="Quay màn hình đặt hũ ảo lên bàn bằng AR" />
            ) : (
              <div className="photo-missing">
                <div style={{ width: '40%' }}><JarArt variant={['dau-bong-hoa', 'macaron', 'do-rieng']} /></div>
                <span className="small" style={{ position: 'absolute', bottom: 8 }}>Video cần thay: {AR_VIDEO.split('/').pop()}</span>
              </div>
            )}
          </div>
          <div className="stack">
            <h2 id="tu-ghep-title">Tự ghép hũ, xem thử trên bàn của bạn</h2>
            <p>Chọn ruột hũ theo ý thích và ngân sách, từ 69.000đ. Mở camera để đặt hũ ảo lên bàn thật và xem đúng kích thước trước khi mua.</p>
            <div><Link className="btn" href="/tu-ghep-hu">Thử ngay</Link></div>
          </div>
        </div>
      </section>

      {TIKTOK_VIDEOS.length > 0 && (
        <section className="section container" aria-labelledby="cau-chuyen">
          <h2 id="cau-chuyen">Mỗi hũ một câu chuyện</h2>
          <p className="muted">Những chiếc hũ được gói bằng tay, kể bằng video trên TikTok.</p>
          <div className="grid-products">
            {TIKTOK_VIDEOS.map((v) => (
              <div key={v.url} className="stack">
                {tiktokId(v.url) ? (
                  <iframe src={`https://www.tiktok.com/embed/v2/${tiktokId(v.url)}`} title="Video TikTok Hũ Thương" loading="lazy"
                    style={{ width: '100%', aspectRatio: '9 / 16', border: 0, borderRadius: 12 }} allow="encrypted-media" />
                ) : <a href={v.url} target="_blank" rel="noopener noreferrer">Xem video trên TikTok</a>}
                <Link className="btn btn-sm" href={`/san-pham/${PRODUCT_BY_SKU[v.sku]?.slug ?? ''}?src=tiktok`}>Mua hũ này</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="container">
        <div className="strip">
          <p style={{ margin: 0 }}>Hũ không dùng nữa? Gửi lại cho Hũ Thương để nhận <strong>voucher 20.000đ</strong> cho đơn sau.</p>
          <Link className="btn btn-ghost" href="/gui-lai-hu">Tìm hiểu</Link>
        </div>
      </section>

      <section className="section container" aria-labelledby="mua-o-dau">
        <h2 id="mua-o-dau">Mua Hũ Thương ở đâu</h2>
        <p>Website là nơi duy nhất có Tự ghép hũ, AR và Hũ Macaron. Các hũ có sẵn khác cũng có trên Shopee và TikTok Shop.</p>
        {(shops.length > 0 || socials.length > 0) && (
          <div className="row">
            {[...shops, ...socials].map(([n, u]) => <a key={n} className="btn btn-ghost" href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}
          </div>
        )}
      </section>
    </>
  );
}
