'use client';
// Ảnh thật của nhóm; file chưa có thì hiện khung ghi tên ảnh cần thay + hình minh họa (không dùng ảnh mạng/AI, §5.3).
import { useEffect, useRef, useState } from 'react';
import JarArt, { type JarVariant } from './JarArt';

export default function ProductMedia({ src, alt, variant }: { src: string; alt: string; variant: JarVariant }) {
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // Ảnh lỗi trước khi React gắn sự kiện thì onError không chạy, nên kiểm tra lại khi mount
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setMissing(true);
  }, []);
  if (missing)
    return (
      <div className="photo-missing" title={`Cần ảnh: ${src}`}>
        <JarArt variant={variant} title={alt} className="media-fill" />
        <span style={{ position: 'absolute', bottom: 6, left: 6, right: 6 }} className="small">Ảnh cần thay: {src.split('/').pop()}</span>
      </div>
    );
  return <img ref={ref} src={src} alt={alt} className="media-fill" loading="lazy" onError={() => setMissing(true)} />;
}
