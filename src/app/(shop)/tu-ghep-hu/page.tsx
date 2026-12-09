import type { Metadata } from 'next';
import { Suspense } from 'react';
import Studio from '@/components/Studio';

export const metadata: Metadata = {
  title: 'Tự ghép hũ và xem thử bằng AR',
  description: 'Chọn ruột hũ theo ý thích và ngân sách, từ 69.000đ. Xem hũ 3D và đặt hũ ảo lên bàn thật bằng AR.',
};

export default function Page() {
  return (
    <Suspense fallback={<div className="container section"><span className="spinner" /> Đang mở hũ…</div>}>
      <Studio />
    </Suspense>
  );
}
