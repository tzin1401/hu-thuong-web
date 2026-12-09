'use client';
import { useRouter } from 'next/navigation';
import { addItem } from '@/lib/client/store';
import { track } from '@/lib/client/track';
import { PRODUCT_BY_SKU } from '@/lib/catalog';

export default function AddToCart({ sku, from, buyNow, small, disabled }: {
  sku: string; from: 'trang-chu' | 'san-pham'; buyNow?: boolean; small?: boolean; disabled?: boolean;
}) {
  const router = useRouter();
  const p = PRODUCT_BY_SKU[sku];
  const add = () => {
    addItem(sku, null, 1, buyNow);
    track('add_to_cart', { sku, gia: p.gia, tu: from, da_xem_ar: sessionStorage.getItem('ht_ar') === '1' });
    if (buyNow) router.push('/dat-hang');
  };
  if (disabled) return <button className={`btn btn-ghost ${small ? 'btn-sm' : ''}`} disabled>Hết hàng</button>;
  return (
    <button className={`btn ${buyNow ? 'btn-pay' : small ? 'btn-ghost btn-sm' : ''}`} onClick={add}>
      {buyNow ? 'Mua ngay' : 'Thêm vào giỏ'}
    </button>
  );
}
