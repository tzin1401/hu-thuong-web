'use client';
import { useEffect } from 'react';
import { track } from '@/lib/client/track';
import { useStock } from '@/lib/client/useStock';
import { StockBadge, isOut } from './ProductGrid';
import AddToCart from './AddToCart';

export function TrackView({ sku }: { sku: string }) {
  useEffect(() => track('view_item', { sku }), [sku]);
  return null;
}

// Tình trạng còn hàng; với render="add" thì hiện nút Thêm vào giỏ (vô hiệu khi hết)
export function ProductStock({ sku, render }: { sku: string; render?: 'add' }) {
  const stock = useStock();
  if (render === 'add') return <AddToCart sku={sku} from="san-pham" disabled={isOut(sku, stock)} />;
  return <StockBadge sku={sku} stock={stock} />;
}
