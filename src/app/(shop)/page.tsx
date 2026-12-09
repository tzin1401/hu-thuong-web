import Link from 'next/link';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import JarArt from '@/components/JarArt';
import ProductGrid from '@/components/ProductGrid';
import HeroJar3D from '@/components/HeroJar3D';
import { CollageTitle, Sticker } from '@/components/Stickers';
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
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 id="hero-title" className="sr-only">Hũ Thương</h1>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="hero-logo" src="/brand/logo-640.webp" alt="" width={732} height={411} fetchPriority="high" />
            <p className="slogan">Made to be loved twice.</p>
            <p>Hũ quà tự tay gói, kèm <span className="mark">thiệp hạt giống</span>. Dùng hết quà thì gieo thiệp, chiếc hũ thành chậu cây.</p>
            <div className="row" style={{ marginTop: 20 }}>
              <Link className="btn btn-red" href="/tu-ghep-hu">Tự ghép hũ của bạn <Sticker name="sparkle" size={20} /></Link>
              <Link className="btn btn-ghost" href="#hu-co-san">Xem hũ có sẵn</Link>
            </div>
          </div>
          <div className="hero-stage">
            <div className="blob" aria-hidden />
            <HeroJar3D />
            <Sticker name="star" size={88} className="deco wiggle" style={{ left: '2%', top: '6%' }} />
            <Sticker name="bang" size={70} className="deco float" style={{ right: '4%', top: '2%' }} />
            <Sticker name="cookie" size={72} className="deco float" style={{ left: '0%', bottom: '14%', animationDelay: '-1.5s' }} />
            <Sticker name="cat" size={96} className="deco" style={{ right: '0%', bottom: '4%' }} />
            <Sticker name="heart" size={44} className="deco wiggle" style={{ right: '22%', top: '18%', animationDelay: '-0.8s' }} />
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <span key={k}>
              <span>Tự ghép tới khi đầy hũ</span><span>Thiệp hạt giống viết tay</span><span>Xem thử bằng AR</span>
              <span>Gieo thiệp, hũ thành chậu cây</span><span>Gửi lại hũ nhận voucher</span><span>Made to be loved twice</span>
            </span>
          ))}
        </div>
      </div>

      <section className="section container" aria-labelledby="vong-doi">
        <Sticker name="sprout" size={70} className="deco float" style={{ right: 'var(--pad)', top: 40 }} />
        <p className="center" style={{ margin: '0 auto' }}><span className="kicker">vòng đời một chiếc hũ</span></p>
        <h2 id="vong-doi" className="center">Một chiếc hũ, hai lần được thương</h2>
        <div className="steps" style={{ marginTop: 32 }}>
          {[
            { art: ['cookie', 'macaron', 'do-rieng'] as const, t: 'Mở hũ, đọc thiệp.', d: 'Lời nhắn viết tay của người tặng nằm trong tấm thiệp hạt giống.' },
            { art: ['cookie', 'cookie', 'cookie'] as const, t: 'Thưởng thức phần quà.', d: 'Bánh quy, macaron, kẹo, hoặc món đồ riêng người tặng tự bỏ vào.' },
            { art: 'plant' as const, t: 'Gieo thiệp, hũ thành chậu cây.', d: 'Cho viên đất nén vào hũ, gieo tấm thiệp, tưới nước và chờ mầm lên.' },
          ].map((s, i) => (
            <div key={i} className="card reveal stack">
              <span className={`tape ${['', 'yellow', 'mint'][i]}`} aria-hidden />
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
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div>
            <span className="kicker">gói sẵn, chỉ cần trao tay</span>
            <h2 id="hu-co-san-title" style={{ marginBottom: 8 }}>Hũ có sẵn</h2>
          </div>
          <Sticker name="bow" size={64} className="wiggle" />
        </div>
        <ProductGrid />
      </section>

      <section className="section container" aria-labelledby="tu-ghep-title">
        <div className="split">
          <div className="card" style={{ padding: 0, overflow: 'hidden', aspectRatio: '4 / 3', position: 'relative', rotate: '-1.5deg' }}>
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
            <span className="kicker">chỉ có trên website</span>
            <h2 id="tu-ghep-title">Tự ghép hũ, xem thử trên bàn của bạn</h2>
            <p>Chọn ruột hũ theo ý thích và ngân sách, từ 69.000đ. Mở nắp, thả từng món vào hũ, viết lời nhắn lên thiệp. Rồi mở camera đặt hũ ảo lên bàn thật, đúng kích thước.</p>
            <ul className="stack small" style={{ listStyle: 'none', padding: 0, gap: 6 }}>
              <li><Sticker name="cookie" size={24} /> Thả món tới khi gần đầy hũ, thiệp hạt giống, 5 phụ kiện tặng kèm</li>
              <li><Sticker name="heart" size={24} /> Lời nhắn được viết tay lên thiệp thật</li>
              <li><Sticker name="sparkle" size={24} /> AR trên iPhone và Android</li>
            </ul>
            <div><Link className="btn btn-red" href="/tu-ghep-hu">Thử ngay</Link></div>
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
        <div className="strip reveal">
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <Sticker name="jar" size={56} className="wiggle" />
            <p style={{ margin: 0 }}>Hũ không dùng nữa? Gửi lại cho Hũ Thương để nhận <strong style={{ color: 'var(--butter)' }}>voucher 20.000đ</strong> cho đơn sau.</p>
          </div>
          <Link className="btn btn-ghost" href="/gui-lai-hu">Tìm hiểu</Link>
        </div>
      </section>

      <section className="section container" aria-labelledby="mua-o-dau">
        <CollageTitle as="h2" text="Mua ở đâu?" className="collage-left" />
        <span id="mua-o-dau" className="sr-only">Mua Hũ Thương ở đâu</span>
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
