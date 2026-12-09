'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="container center" style={{ padding: '96px var(--pad)' }}>
      <h1>Có lỗi xảy ra</h1>
      <p style={{ margin: '0 auto 24px' }}>Có lỗi xảy ra phía Hũ Thương. Vui lòng thử lại sau ít phút.</p>
      <button className="btn" onClick={reset}>Thử lại</button>
    </main>
  );
}
