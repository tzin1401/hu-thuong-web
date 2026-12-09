// Bộ sticker/icon tự vẽ theo tinh thần logo Hũ Thương: giấy xé, miếng vá chỉ khâu, mèo đen, dấu chấm than đỏ.
// Chỉ để trang trí: luôn aria-hidden.
const INK = '#2B1A14';

const S = {
  // mèo đen ngồi, mắt vàng, đuôi cong
  cat: (
    <g>
      <path d="M22 88c-6-20 0-40 12-48l-4-22 14 14c4-1 8-1 12 0l14-14-4 22c12 8 18 28 12 48z" fill="#1F1A17" />
      <path d="M78 86c14 0 18-12 12-22" stroke="#1F1A17" strokeWidth="7" fill="none" strokeLinecap="round" />
      <ellipse cx="41" cy="50" rx="6" ry="7.5" fill="#F6E7A8" /><ellipse cx="59" cy="50" rx="6" ry="7.5" fill="#F6E7A8" />
      <ellipse cx="42" cy="51" rx="2" ry="5.5" fill="#1F1A17" /><ellipse cx="60" cy="51" rx="2" ry="5.5" fill="#1F1A17" />
      <path d="M47 60l3 3 3-3z" fill="#E58A9A" />
    </g>
  ),
  // mèo trắng nét vẽ tay đang há miệng (giống doodle trên logo, vẽ lại)
  catWhite: (
    <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M18 80c-8-22 2-44 14-50l-2-18 14 12c6-2 12-2 18 0l14-12-2 18c12 6 22 28 14 50z" fill="#fff" />
      <circle cx="38" cy="48" r="6" fill="#fff" /><circle cx="62" cy="48" r="6" fill="#fff" />
      <circle cx="39" cy="49" r="2" fill={INK} /><circle cx="61" cy="49" r="2" fill={INK} />
      <ellipse cx="50" cy="66" rx="7" ry="9" fill="#C0141E" />
      <path d="M12 52h12M10 60h12M76 52h12M78 60h12" fill="none" />
    </g>
  ),
  // ngôi sao vá đỏ có đường chỉ khâu
  star: (
    <g>
      <path d="M50 6l12 28 30 2-23 19 8 30-27-17-27 17 8-30L8 36l30-2z" fill="#C0141E" stroke="#8E0F16" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 18l8 19 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z" fill="none" stroke="#FFE3D6" strokeWidth="2.2" strokeDasharray="4 4" strokeLinejoin="round" />
    </g>
  ),
  cookie: (
    <g>
      <path d="M50 8c22 0 42 18 42 42S74 92 50 92 8 74 8 50 28 8 50 8z" fill="#D9A15B" stroke="#9C6A2E" strokeWidth="3" />
      <path d="M50 16c18 0 34 15 34 34" fill="none" stroke="#EEC48A" strokeWidth="4" strokeLinecap="round" />
      {[[32, 36], [60, 30], [44, 58], [68, 56], [30, 64], [54, 74]].map(([x, y]) => <path key={`${x}`} d={`M${x} ${y}l5-3 4 4-2 5-6 0z`} fill="#3B2012" />)}
    </g>
  ),
  bow: (
    <g stroke="#7A1219" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M50 46C38 26 12 22 12 40s26 18 38 6z" fill="#C0141E" />
      <path d="M50 46C62 26 88 22 88 40s-26 18-38 6z" fill="#C0141E" />
      <path d="M44 50l-14 38 12-6 8 10 4-40zM56 50l14 38-12-6-8 10-4-40z" fill="#B3202A" />
      <rect x="42" y="38" width="16" height="16" rx="6" fill="#D93B48" />
    </g>
  ),
  bang: (
    <g fill="#C0141E" stroke="#7A1219" strokeWidth="2">
      <path d="M26 10h14l-4 52h-8z" transform="rotate(-10 33 36)" /><circle cx="28" cy="80" r="7" />
      <path d="M62 8h16l-5 58h-8z" transform="rotate(8 70 36)" /><circle cx="74" cy="86" r="8" />
    </g>
  ),
  jar: (
    <g strokeLinejoin="round">
      <rect x="26" y="6" width="48" height="16" rx="5" fill="#1F1A17" />
      <path d="M30 22h40v6l12 10v44c0 6-4 10-10 10H28c-6 0-10-4-10-10V38l12-10z" fill="#E8F3EE" stroke={INK} strokeWidth="3" />
      <path d="M24 58c8-6 16 4 26-2s18 2 26-2v26c0 4-2 6-6 6H30c-4 0-6-2-6-6z" fill="#F4A7B9" />
      <circle cx="38" cy="70" r="5" fill="#D9A15B" /><circle cx="56" cy="74" r="6" fill="#F6DC7A" /><circle cx="66" cy="64" r="4" fill="#A8DCC4" />
      <path d="M28 28c10 6 34 6 44 0" stroke="#B68B57" strokeWidth="4" fill="none" />
      <path d="M30 40v12" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  heart: (
    <g>
      <path d="M50 88C20 66 8 50 8 32 8 18 20 8 32 8c8 0 14 4 18 10 4-6 10-10 18-10 12 0 24 10 24 24 0 18-12 34-42 56z" fill="#D93B48" stroke="#8E0F16" strokeWidth="3" />
      <path d="M26 26c4-6 10-6 14-2" stroke="#FFC9D1" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
  sprout: (
    <g strokeLinecap="round">
      <path d="M50 92V46" stroke="#4E7A3A" strokeWidth="5" />
      <path d="M50 52C30 52 16 40 14 22c18 0 34 10 36 30zM50 44c4-18 18-30 36-30-2 18-16 30-36 30z" fill="#7DBB5F" stroke="#3E6B2F" strokeWidth="3" />
      <path d="M22 92h56" stroke="#6B4A33" strokeWidth="6" />
    </g>
  ),
  flower: (
    <g>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="50" cy="28" rx="15" ry="22" fill="#F49AB0" stroke="#C25472" strokeWidth="2.5" transform={`rotate(${a} 50 50)`} />)}
      <circle cx="50" cy="50" r="12" fill="#F6DC7A" stroke="#C99A2E" strokeWidth="2.5" />
    </g>
  ),
  // miếng vá denim xanh có chỉ khâu
  patch: (
    <g>
      <rect x="8" y="14" width="84" height="72" rx="10" fill="#3D5A8A" stroke="#22375C" strokeWidth="3" transform="rotate(-4 50 50)" />
      <rect x="16" y="22" width="68" height="56" rx="6" fill="none" stroke="#C9D6EE" strokeWidth="2.2" strokeDasharray="5 4" transform="rotate(-4 50 50)" />
    </g>
  ),
  sparkle: <path d="M50 4c4 26 20 42 46 46-26 4-42 20-46 46-4-26-20-42-46-46 26-4 42-20 46-46z" fill="#F2C14E" stroke="#B58A1E" strokeWidth="2.5" strokeLinejoin="round" />,
  tape: <rect x="4" y="30" width="92" height="40" fill="#F4A7B9" opacity="0.85" transform="rotate(-8 50 50)" />,
} as const;

export type StickerName = keyof typeof S;

export function Sticker({ name, size = 48, className = '', style, rotate = 0 }: {
  name: StickerName; size?: number; className?: string; style?: React.CSSProperties; rotate?: number;
}) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden focusable="false"
      className={`sticker ${className}`} style={{ ...style, rotate: rotate ? `${rotate}deg` : undefined }}>
      {S[name]}
    </svg>
  );
}

// Tiêu đề kiểu chữ cắt dán như logo: mỗi chữ cái một mảnh giấy màu, xoay lệch nhẹ
const TILES = [
  ['#FBF6EC', '#7A2424'], ['#C0141E', '#FFF6E8'], ['#1F1A17', '#FFF6E8'], ['#F3E3C8', '#C0141E'],
  ['#7A2424', '#FFF6E8'], ['#FFFFFF', '#1F1A17'], ['#E8D9BE', '#7A2424'],
];
export function CollageTitle({ text, as: Tag = 'h1', className = '' }: { text: string; as?: 'h1' | 'h2' | 'span'; className?: string }) {
  let n = 0;
  return (
    <Tag className={`collage ${className}`} aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} className="collage-word" aria-hidden>
          {[...word].map((ch, i) => {
            const k = n++;
            const [bg, fg] = TILES[(k * 5 + 3) % TILES.length];
            return (
              <span key={i} className="collage-tile" style={{ background: bg, color: fg, rotate: `${((k * 37) % 13) - 6}deg`, animationDelay: `${k * 40}ms` }}>{ch}</span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
