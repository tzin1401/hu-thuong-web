import Link from 'next/link';
import { SOCIAL } from '@/lib/catalog';

const social = [
  ['Shopee', SOCIAL.shopee], ['TikTok Shop', SOCIAL.tiktokShop], ['TikTok', SOCIAL.tiktok],
  ['Facebook', SOCIAL.facebook], ['Instagram', SOCIAL.instagram],
].filter(([, url]) => url);

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-cols">
          <div>
            <div className="brand" style={{ color: 'var(--surface)' }}>Hũ Thương</div>
            <p className="small" style={{ marginTop: 12 }}>
              <em>Made to be loved twice.</em> Món quà được thương lần đầu khi mở hũ, và thương lần nữa khi hạt nảy mầm.
            </p>
          </div>
          <div>
            <h3 className="label" style={{ color: 'var(--line)' }}>Mua sắm</h3>
            <ul>
              <li><Link href="/#hu-co-san">Hũ có sẵn</Link></li>
              <li><Link href="/tu-ghep-hu">Tự ghép hũ</Link></li>
              <li><Link href="/san-pham/hu-trong-tai-su-dung">Hũ trống tái sử dụng</Link></li>
              <li><Link href="/tra-cuu-don">Tra cứu đơn</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="label" style={{ color: 'var(--line)' }}>Hỗ trợ</h3>
            <ul>
              <li><Link href="/huong-dan">Hướng dẫn dùng quà</Link></li>
              <li><Link href="/hoi-dap">Hỏi đáp</Link></li>
              <li><Link href="/chinh-sach/giao-hang">Chính sách giao hàng</Link></li>
              <li><Link href="/chinh-sach/doi-tra">Chính sách đổi trả</Link></li>
              <li><Link href="/chinh-sach/thanh-toan">Chính sách thanh toán</Link></li>
              <li><Link href="/chinh-sach/bao-mat">Chính sách bảo mật</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="label" style={{ color: 'var(--line)' }}>Kết nối</h3>
            <ul>
              <li><Link href="/ve-chung-toi">Về Hũ Thương</Link></li>
              {social.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          © 2026 Hũ Thương · Dự án học tập môn Thương mại điện tử (IS334) – Nhóm 5, Trường Đại học Công nghệ Thông tin – ĐHQG TP.HCM.
        </div>
      </div>
    </footer>
  );
}
