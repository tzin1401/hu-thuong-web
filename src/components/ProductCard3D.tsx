'use client';
import { useState } from 'react';
import JarViewer from './JarViewer';

// Nút "Xem 3D" trên trang sản phẩm: chỉ tải mô hình khi khách bấm (§6.2)
export default function ProductCard3D({ model, cauHinh, name }: { model: string; cauHinh: string[] | null; name: string }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <div className="row">
        <button className="btn btn-ghost" onClick={() => setOpen(true)}>Xem 3D</button>
        <span className="small muted">Xoay hũ và đặt lên bàn của bạn bằng AR</span>
      </div>
    );
  return <JarViewer src={`/models/${model}`} alt={`Mô hình 3D ${name}`} cauHinh={cauHinh} />;
}
