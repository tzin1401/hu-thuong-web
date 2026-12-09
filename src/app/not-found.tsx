import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="container center" style={{ padding: '96px var(--pad)' }}>
      <h1>Không tìm thấy trang này</h1>
      <p style={{ margin: '0 auto 24px' }}>Có thể đường dẫn đã đổi.</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link className="btn" href="/">Về trang chủ</Link>
        <Link className="btn btn-ghost" href="/#hu-co-san">Xem hũ có sẵn</Link>
      </div>
    </main>
  );
}
