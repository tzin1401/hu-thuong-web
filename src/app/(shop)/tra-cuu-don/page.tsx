import type { Metadata } from 'next';
import LookupForm from '@/components/LookupForm';

export const metadata: Metadata = { title: 'Tra cứu đơn', robots: { index: false } };

export default function Page() {
  return (
    <div className="container" style={{ paddingTop: 40 }}>
      <h1>Tra cứu đơn</h1>
      <p>Nhập mã đơn (dạng HT2612090427) và số điện thoại đặt hàng.</p>
      <LookupForm />
    </div>
  );
}
