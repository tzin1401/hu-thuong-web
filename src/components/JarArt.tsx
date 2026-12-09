// Hình minh họa hũ lục giác vẽ bằng SVG theo các phần món (đáy → miệng), mỗi phần cao theo thể tích.
// Dùng ở giỏ hàng, trang đơn, quản trị (người xếp hũ nhìn để xếp đúng) và làm hình tạm khi chưa có ảnh thật.
import { MENU_BY_CODE, PRODUCT_BY_SKU, type MenuCode } from '@/lib/catalog';

export type JarVariant = MenuCode[] | 'xmas' | 'card' | 'plant';

export function variantOf(sku: string, cauHinh?: MenuCode[] | null): JarVariant {
  if (cauHinh) return cauHinh;
  const p = PRODUCT_BY_SKU[sku];
  if (!p || p.loai === 'thiep') return 'card';
  if (p.loai === 'giang-sinh') return 'xmas';
  return p.cauHinhGanNhat ?? ['do-rieng', 'do-rieng', 'do-rieng'];
}

function Layer({ code, y, h, i }: { code: MenuCode; y: number; h: number; i: number }) {
  const c = MENU_BY_CODE[code].mau;
  const cx = (k: number) => 52 + ((k * 37 + i * 19) % 96);
  if (code === 'do-rieng')
    return (
      <g>
        <rect x="50" y={y + 4} width="100" height={h - 8} rx="6" fill="none" stroke="#6B625A" strokeDasharray="4 4" opacity="0.6" />
        <rect x="84" y={y + h / 2 - 9} width="32" height="20" rx="2" fill="#F6F1E8" stroke="#7A2424" strokeWidth="1.2" />
        <path d={`M84 ${y + h / 2 - 9} l16 11 l16 -11`} fill="none" stroke="#7A2424" strokeWidth="1.2" />
      </g>
    );
  if (code === 'cookie')
    return (
      <g>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <g key={k}>
            <ellipse cx={cx(k)} cy={y + h - 10 - (k % 3) * 13} rx="17" ry="8" fill={c} stroke="#8A5527" strokeWidth="1" />
            <circle cx={cx(k) - 5} cy={y + h - 12 - (k % 3) * 13} r="1.8" fill="#4A2C17" />
            <circle cx={cx(k) + 6} cy={y + h - 9 - (k % 3) * 13} r="1.5" fill="#4A2C17" />
          </g>
        ))}
      </g>
    );
  if (code === 'macaron') {
    const colors = ['#F5D76E', '#9CC9E0', '#F2A7B9', '#A9D8A0'];
    return (
      <g>
        {[0, 1, 2, 3].map((k) => (
          <g key={k} transform={`translate(${62 + k * 24} ${y + h - 14 - (k % 2) * 16})`}>
            <ellipse rx="12" ry="6" cy="-5" fill={colors[k]} />
            <rect x="-11" y="-4" width="22" height="4" fill="#FFF7EA" />
            <ellipse rx="12" ry="6" cy="4" fill={colors[k]} />
          </g>
        ))}
      </g>
    );
  }
  if (code === 'dau-bong-hoa')
    return (
      <g>
        {[0, 1, 2].map((k) => <circle key={k} cx={64 + k * 34} cy={y + h - 12} r="11" fill="#E58A9A" stroke="#B85468" />)}
        {[0, 1, 2, 3].map((k) => (
          <g key={'f' + k} transform={`translate(${58 + k * 28} ${y + 14 + (k % 2) * 8})`}>
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="4" ry="7" cy="-6" transform={`rotate(${a})`} fill={['#F7C548', '#F28CB1', '#8CC7F2', '#B7E08C'][k]} />)}
            <circle r="3" fill="#FFF" />
          </g>
        ))}
      </g>
    );
  // marshmallow
  return (
    <g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <rect key={k} x={52 + (k % 4) * 24} y={y + h - 18 - Math.floor(k / 4) * 18} width="18" height="15" rx="5"
          fill={k % 2 ? '#F3E3EC' : '#FFFFFF'} stroke="#E2B8CB" />
      ))}
    </g>
  );
}

export default function JarArt({ variant, className, title }: { variant: JarVariant; className?: string; title?: string }) {
  if (variant === 'card')
    return (
      <svg viewBox="0 0 200 250" className={className} role="img" aria-label={title ?? 'Thiệp hạt giống'}>
        <rect x="45" y="55" width="110" height="150" rx="4" fill="#F1E9DA" stroke="#D9CFC1" transform="rotate(-6 100 130)" />
        <rect x="50" y="50" width="110" height="150" rx="4" fill="#FBF6EC" stroke="#D9CFC1" />
        {Array.from({ length: 24 }, (_, k) => <circle key={k} cx={60 + ((k * 37) % 92)} cy={62 + ((k * 53) % 128)} r="1.6" fill={['#5B4636', '#2F2A24', '#8A6A3E'][k % 3]} />)}
        <text x="105" y="135" textAnchor="middle" fontSize="13" fill="#7A2424" fontFamily="serif">Lời thương</text>
      </svg>
    );
  const layers: (MenuCode | 'xmas' | 'soil')[] = variant === 'xmas' ? ['marshmallow', 'xmas', 'marshmallow']
    : variant === 'plant' ? ['soil', 'soil', 'soil'] : variant;
  const top = 68, bottom = 222;
  const share = (c: (typeof layers)[number]) => (c === 'xmas' || c === 'soil' ? 1 / 3 : MENU_BY_CODE[c].theTich);
  const ys = layers.map((_, i) => bottom - layers.slice(0, i + 1).reduce((s, c) => s + share(c), 0) * (bottom - top));
  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label={title ?? 'Hũ quà Hũ Thương'}>
      <defs>
        <clipPath id="jar-in"><path d="M46 66 L154 66 L156 218 Q156 224 150 224 L50 224 Q44 224 44 218 Z" /></clipPath>
      </defs>
      <g clipPath="url(#jar-in)">
        {layers.map((code, i) => {
          const y = ys[i], h = share(code) * (bottom - top);
          if (code === 'soil') return <rect key={i} x="40" y={i === 2 ? y + 22 : y} width="120" height={i === 2 ? h - 22 : h} fill="#5B3F2A" />;
          if (code === 'xmas')
            return (
              <g key={i}>
                <path d={`M70 ${y + h - 6} v-26 a10 10 0 0 1 20 0`} fill="none" stroke="#C0141E" strokeWidth="5" />
                <path d={`M70 ${y + h - 6} v-26 a10 10 0 0 1 20 0`} fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="4 6" />
                <path d={`M118 ${y + h - 6} l12 -30 l12 30 z`} fill="#2F6B3A" />
                <circle cx="100" cy={y + 12} r="7" fill="#fff" stroke="#C0141E" strokeWidth="2" />
              </g>
            );
          return <Layer key={i} code={code} y={y} h={h} i={i} />;
        })}
      </g>
      {variant === 'plant' && (
        <g stroke="#2F6B3A" strokeWidth="3" fill="#4C8B4F">
          <path d="M100 140 C100 110 100 90 100 60" fill="none" />
          <ellipse cx="86" cy="80" rx="14" ry="7" transform="rotate(-25 86 80)" />
          <ellipse cx="114" cy="70" rx="14" ry="7" transform="rotate(25 114 70)" />
        </g>
      )}
      <path d="M44 62 L156 62 L158 218 Q158 226 150 226 L50 226 Q42 226 42 218 Z" fill="rgba(255,255,255,0.18)" stroke="#B8AE9F" strokeWidth="2" />
      <path d="M72 64 L72 224 M128 64 L128 224" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
      <path d="M52 80 L52 200" stroke="rgba(255,255,255,0.7)" strokeWidth="4" strokeLinecap="round" />
      {variant !== 'plant' && (
        <>
          <rect x="58" y="36" width="84" height="26" rx="5" fill="#151515" />
          <rect x="58" y="36" width="84" height="6" rx="3" fill="#2a2a2a" />
          <path d="M60 64 Q100 74 140 64" fill="none" stroke="#B08A5A" strokeWidth="3" />
          <rect x="138" y="70" width="18" height="24" rx="2" fill="#F1E9DA" stroke="#B08A5A" transform="rotate(12 147 82)" />
        </>
      )}
      <rect x="84" y="148" width="32" height="32" rx="3" fill="#FBF6EC" opacity="0.9" />
      <text x="100" y="168" textAnchor="middle" fontSize="7" fill="#C0141E" fontFamily="serif" letterSpacing="1">HŨ THƯƠNG</text>
    </svg>
  );
}
