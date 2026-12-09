'use client';
import { useEffect, useRef, useState } from 'react';
import JarArt from './JarArt';

// Hũ 3D trên miếng vá jean ở trang chủ. Trong lúc nạp three.js (hoặc máy không vẽ được 3D) thì hiện hình vẽ SVG.
export default function HeroJar3D() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dispose: (() => void) | undefined, dead = false;
    import('@/lib/jar3d/showcase')
      .then(({ mountShowcase }) => mountShowcase(ref.current!, () => !dead && setReady(true)))
      .then((d) => { if (dead) d(); else dispose = d; })
      .catch(() => {});
    return () => { dead = true; dispose?.(); };
  }, []);
  return (
    <div className="hero-jar3d" ref={ref} title="Kéo để xoay hũ">
      {!ready && <div className="jar-float"><JarArt variant={['cookie', 'macaron', 'do-rieng']} /></div>}
    </div>
  );
}
