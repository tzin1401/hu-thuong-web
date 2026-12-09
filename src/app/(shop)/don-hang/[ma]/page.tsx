import type { Metadata } from 'next';
import { Suspense } from 'react';
import OrderPage from '@/components/OrderView';

// Trang đơn có token trong đường dẫn: không cho máy tìm kiếm lưu, không gửi referrer (next.config.ts)
export const metadata: Metadata = { title: 'Đơn hàng', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="container section"><span className="spinner" /> Đang tải đơn…</div>}>
      <OrderPage />
    </Suspense>
  );
}
