'use client';
import { useMemo, useState } from 'react';
import { normalizeConfig } from '@/lib/domain/pricing';
import type { JarSpec } from '@/lib/jar3d/scene';
import Jar3D from './Jar3D';
import { MODELS_VERSION } from '@/lib/models-version';

// Nút "Xem 3D" trên trang sản phẩm: chỉ tải three.js khi khách bấm (§6.2)
export default function ProductCard3D({ model, cauHinh, name }: { model: string; cauHinh: string[] | null; name: string }) {
  const [open, setOpen] = useState(false);
  const spec = useMemo<JarSpec>(() => {
    const o = normalizeConfig(cauHinh);
    return o ? { kind: 'custom', slots: o } : { kind: 'xmas', decor: ['no-ruy-bang'] };
  }, [cauHinh]);
  const card = useMemo(() => ({ thiep: spec.kind === 'xmas' ? 'giang-sinh' as const : 'hat-giong' as const, loi: '' }), [spec]);
  if (!open)
    return (
      <div className="row">
        <button className="btn btn-ghost" onClick={() => setOpen(true)}>✦ Xem 3D</button>
        <span className="small muted">Mở nắp, xoay hũ và đặt lên bàn của bạn bằng AR</span>
      </div>
    );
  return <Jar3D spec={spec} card={card} cardPlaceholder="Lời nhắn của bạn sẽ nằm ở đây" label={`Mô hình 3D ${name}`} arFallback={`/models/${model}?v=${MODELS_VERSION}`} cauHinh={cauHinh} compact />;
}
