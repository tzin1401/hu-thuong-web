'use client';
// Khung 3D + AR dùng <model-viewer> (§4.3.5, Phụ lục H.7).
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import Modal from './Modal';
import { device } from '@/lib/client/track';
import { sessionFlag } from '@/lib/client/store';
import { track } from '@/lib/client/track';
import { MODELS_VERSION } from '@/lib/models-version';

type MV = HTMLElement & { canActivateAR?: boolean; activateAR?: () => void };

export default function JarViewer({ src, alt, cauHinh, onArExit, extraToolbar }: {
  src: string;
  alt: string;
  cauHinh: string[] | null;
  onArExit?: () => void;
  extraToolbar?: React.ReactNode;
}) {
  const ref = useRef<MV>(null);
  const [ready, setReady] = useState(false); // đã nạp thư viện model-viewer
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [canAR, setCanAR] = useState<boolean | null>(null);
  const [guide, setGuide] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  // Đọc loại máy sau khi mount để HTML máy chủ và trình duyệt khớp nhau
  const [dev, setDev] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setDev(device());
    setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches);
    import('@google/model-viewer').then(() => setReady(true)).catch(() => setStatus('error'));
  }, []);

  useEffect(() => { setStatus('loading'); }, [src, retry]);

  useEffect(() => {
    const mv = ref.current;
    if (!ready || !mv) return;
    let viewed = false, presenting = false;
    const data = () => ({ cau_hinh: cauHinh, che_do: src.includes('chau-cay') ? 'chau-cay' : 'khi-tang' });
    const onLoad = () => { setStatus('ok'); setCanAR(!!mv.canActivateAR); };
    const onError = () => setStatus('error');
    const onCamera = (e: Event) => {
      if (!viewed && (e as CustomEvent).detail?.source === 'user-interaction') { viewed = true; track('view_3d', { trang: location.pathname, ...data() }); }
    };
    const onAr = (e: Event) => {
      const s = (e as CustomEvent).detail?.status;
      if (s === 'session-started') { presenting = true; sessionFlag('ar', true); track('ar_launch', { ...data(), thiet_bi: device() }); }
      if (s === 'failed') track('ar_fail', data());
      if (s === 'not-presenting' && presenting) { presenting = false; onArExit?.(); }
    };
    mv.addEventListener('load', onLoad);
    mv.addEventListener('error', onError);
    mv.addEventListener('camera-change', onCamera);
    mv.addEventListener('ar-status', onAr);
    return () => {
      mv.removeEventListener('load', onLoad);
      mv.removeEventListener('error', onError);
      mv.removeEventListener('camera-change', onCamera);
      mv.removeEventListener('ar-status', onAr);
    };
  }, [ready, src, cauHinh, onArExit]);

  const showQr = async () => {
    setQr(await QRCode.toDataURL(location.href, { width: 260, margin: 2 }));
    track('ar_qr_shown', { cau_hinh: cauHinh });
  };

  const arButton = dev === 'desktop'
    ? <button className="btn btn-sm" onClick={showQr}>Xem trên bàn của bạn</button>
    : canAR === false
      ? <span className="small card" style={{ padding: '6px 10px' }}>Máy của bạn chưa hỗ trợ AR. Bạn vẫn xoay và phóng to hũ 3D được.</span>
      : <button className="btn btn-sm" onClick={() => setGuide(true)} disabled={status !== 'ok'}>Xem trên bàn của bạn</button>;

  return (
    <div className="viewer">
      {ready && (
        <model-viewer
          key={retry}
          ref={ref}
          src={`${src}?v=${MODELS_VERSION}`}
          alt={alt}
          camera-controls=""
          touch-action="pan-y"
          camera-orbit="30deg 72deg 0.38m"
          min-camera-orbit="auto 20deg 0.22m"
          max-camera-orbit="auto 100deg 0.6m"
          {...(reduced ? {} : { 'auto-rotate': '', 'auto-rotate-delay': '3000', 'rotation-per-second': '12deg' })}
          shadow-intensity="1"
          shadow-softness="0.8"
          exposure="1"
          environment-image="neutral"
          interaction-prompt="auto"
          ar=""
          ar-modes="webxr scene-viewer quick-look"
          ar-scale="fixed"
          ar-placement="floor"
          loading="eager"
          reveal="auto"
        >
          <span slot="ar-button" />
        </model-viewer>
      )}
      {status !== 'ok' && (
        <div className="status" role="status">
          {status === 'loading' ? 'Đang mở hũ…' : (
            <div className="stack center" style={{ pointerEvents: 'auto' }}>
              <span>Chưa tải được hũ 3D. Kiểm tra mạng rồi thử lại.</span>
              <button className="btn btn-sm" onClick={() => setRetry((r) => r + 1)}>Thử lại</button>
            </div>
          )}
        </div>
      )}
      <div className="toolbar">
        <div>{extraToolbar}</div>
        {arButton}
      </div>
      {guide && (
        <Modal title="Xem hũ trên bàn của bạn" onClose={() => setGuide(false)}>
          <p>Hướng camera xuống mặt bàn, di chuyển điện thoại chậm để máy nhận mặt phẳng. Hũ ảo có đúng kích thước thật.</p>
          <button className="btn btn-block" onClick={() => { setGuide(false); ref.current?.activateAR?.(); }}>Mở camera</button>
        </Modal>
      )}
      {qr && (
        <Modal title="Mở trên điện thoại" onClose={() => setQr(null)}>
          <p>Quét mã bằng điện thoại để xem hũ này trên bàn của bạn.</p>
          <div className="qr-box"><img src={qr} alt="Mã QR mở trang này trên điện thoại" style={{ width: 240, height: 240 }} /></div>
        </Modal>
      )}
    </div>
  );
}
