import type { Metadata } from 'next';
import CheckoutForm from '@/components/CheckoutForm';

export const metadata: Metadata = { title: 'Đặt hàng', robots: { index: false } };

export default function Page() {
  return <CheckoutForm />;
}
