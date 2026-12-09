'use client';
import { useState } from 'react';
import ProductMedia from './ProductMedia';
import type { JarVariant } from './JarArt';

export default function Gallery({ images, alt, variant }: { images: string[]; alt: string; variant: JarVariant }) {
  const [i, setI] = useState(0);
  return (
    <div className="gallery">
      <div className="main"><ProductMedia key={images[i]} src={images[i]} alt={`${alt} – ảnh ${i + 1}`} variant={variant} /></div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((src, k) => (
            <button key={src} aria-current={k === i} aria-label={`Xem ảnh ${k + 1}`} onClick={() => setI(k)}>
              <ProductMedia src={src} alt="" variant={variant} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
