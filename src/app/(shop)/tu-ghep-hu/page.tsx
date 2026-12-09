import type { Metadata } from 'next';
import { Suspense } from 'react';
import Studio from '@/components/Studio';

export const metadata: Metadata = {
  title: 'Tự ghép hũ quà và xem thử bằng AR',
  description: 'Chọn ruột hũ theo ngân sách từ 69.000đ, xem hũ 3D và đặt lên bàn của bạn bằng camera trước khi mua.',
};

export default function Page() {
  return (
    <Suspense fallback={<div className="container section"><span className="spinner" /> Đang mở hũ…</div>}>
      <Studio />
    </Suspense>
  );
}
