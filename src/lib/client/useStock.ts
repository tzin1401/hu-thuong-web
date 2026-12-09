'use client';
import { useEffect, useState } from 'react';

export type Stock = {
  'HT-SP4': { con: number; gioi_han: number };
  'HT-TS': { con: number };
  ngay_kin: string[];
};

// Tồn kho Hũ Giáng Sinh, hũ tái sử dụng và các ngày đã kín lịch (GET /api/stock)
export function useStock() {
  const [stock, setStock] = useState<Stock | null>(null);
  useEffect(() => {
    fetch('/api/stock').then((r) => (r.ok ? r.json() : null)).then(setStock).catch(() => {});
  }, []);
  return stock;
}
