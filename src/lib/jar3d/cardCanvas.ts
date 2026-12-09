// Vẽ mặt thiệp lên canvas (chỉ chạy ở trình duyệt). Chữ to, tự co cho vừa để đứng xa vẫn đọc được.
import { CARD_BY_CODE, type CardStyle } from '../catalog.ts';
import { rng } from './kit.ts';

export const CARD_PX = { w: 740, h: 1040 }; // cùng tỉ lệ CARD_W : CARD_H

// Font viết tay do next/font đặt tên ngẫu nhiên, đọc từ biến CSS --font-hand
export function handFont() {
  return getComputedStyle(document.documentElement).getPropertyValue('--font-hand').trim() || '"Patrick Hand", cursive';
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(next).width <= maxW || !cur) cur = next;
      else { lines.push(cur); cur = word; }
    }
    lines.push(cur);
  }
  return lines;
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.1, y + s * 0.1, x - s * 0.5, y + s * 0.05, x - s * 0.5, y - s * 0.2);
  ctx.bezierCurveTo(x - s * 0.5, y - s * 0.5, x - s * 0.1, y - s * 0.55, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.1, y - s * 0.55, x + s * 0.5, y - s * 0.5, x + s * 0.5, y - s * 0.2);
  ctx.bezierCurveTo(x + s * 0.5, y + s * 0.05, x + s * 0.1, y + s * 0.1, x, y + s * 0.35);
  ctx.fill();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, center: string) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.32, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, Math.PI * 2); ctx.fill();
}

// Mèo đen ngồi nhìn lên: hình tự vẽ cho Hũ Thương
function cat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = '#1F1A17';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.42, s * 0.5, 0, 0, Math.PI * 2); ctx.fill(); // thân
  ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.3, 0, Math.PI * 2); ctx.fill(); // đầu
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + k * s * 0.28, y - s * 0.62); ctx.lineTo(x + k * s * 0.26, y - s * 0.95); ctx.lineTo(x + k * s * 0.06, y - s * 0.8);
    ctx.fill();
  }
  ctx.lineWidth = s * 0.09; ctx.lineCap = 'round'; ctx.strokeStyle = '#1F1A17';
  ctx.beginPath(); ctx.moveTo(x + s * 0.38, y + s * 0.35); ctx.quadraticCurveTo(x + s * 0.95, y + s * 0.3, x + s * 0.75, y - s * 0.25); ctx.stroke(); // đuôi
  ctx.fillStyle = '#F6E7A8';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * s * 0.12, y - s * 0.58, s * 0.07, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#1F1A17';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * s * 0.12, y - s * 0.57, s * 0.025, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#C0141E'; heart(ctx, x, y + s * 0.02, s * 0.28);
}

export function drawCard(canvas: HTMLCanvasElement, style: CardStyle, message: string, placeholder: string) {
  const { w, h } = CARD_PX;
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const c = CARD_BY_CODE[style] ?? CARD_BY_CODE['hat-giong'];
  const rand = rng(style);
  const font = handFont();

  // nền giấy + đốm/xơ giấy
  ctx.fillStyle = c.nen; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < (style === 'kraft' ? 900 : 500); i++) {
    ctx.fillStyle = style === 'kraft' ? `rgba(70,40,15,${0.05 + rand() * 0.1})` : `rgba(110,80,50,${0.08 + rand() * 0.18})`;
    const x = rand() * w, y = rand() * h;
    if (style === 'kraft') ctx.fillRect(x, y, 2 + rand() * 14, 1.2);
    else { ctx.beginPath(); ctx.arc(x, y, 1 + rand() * 2.6, 0, Math.PI * 2); ctx.fill(); }
  }

  // viền theo kiểu thiệp
  ctx.strokeStyle = c.vien; ctx.lineWidth = 6; ctx.setLineDash(style === 'hat-giong' || style === 'kraft' ? [18, 12] : []);
  ctx.strokeRect(30, 30, w - 60, h - 60); ctx.setLineDash([]);
  if (style === 'hoa-nhi')
    // hoa nhí rải đều 4 cạnh viền
    for (let i = 0; i < 7; i++)
      for (const [x, y] of [[30 + (i / 6) * (w - 60), 30], [30 + (i / 6) * (w - 60), h - 30], [30, 30 + (i / 6) * (h - 60)], [w - 30, 30 + (i / 6) * (h - 60)]])
        flower(ctx, x, y, 22 + rand() * 10, rand() > 0.5 ? '#F49AB0' : '#FFFFFF', '#F2C14E');
  if (style === 'giang-sinh') {
    for (let x = 0; x < w; x += 40) { ctx.fillStyle = (x / 40) % 2 ? '#2F6B3A' : '#C0141E'; ctx.fillRect(x, 0, 40, 18); ctx.fillRect(x, h - 18, 40, 18); }
    for (const [x, y] of [[90, 100], [w - 90, h - 120]]) {
      ctx.fillStyle = '#2F6B3A';
      for (const a of [-0.6, 0.6]) { ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 30, y + Math.sin(a) * 10, 34, 14, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#C0141E'; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (style === 'meo-den') cat(ctx, w - 130, h - 140, 120);
  if (style === 'hat-giong') { ctx.fillStyle = '#C0141E'; heart(ctx, w / 2, h - 105, 46); }

  // dòng đầu thiệp
  ctx.fillStyle = c.vien; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `44px ${font}`;
  ctx.fillText('Hũ Thương gửi bạn', w / 2, 102);

  // lời nhắn: thử cỡ chữ từ lớn xuống đến khi vừa khung
  const text = message.trim() || placeholder;
  const box = { x: 70, y: 150, w: w - 140, h: h - 330 };
  let size = 132, lines: string[] = [];
  for (; size >= 46; size -= 4) {
    ctx.font = `${size}px ${font}`;
    lines = wrap(ctx, text, box.w);
    if (lines.length * size * 1.08 <= box.h && lines.every((l) => ctx.measureText(l).width <= box.w)) break;
  }
  ctx.fillStyle = message.trim() ? c.muc : `${c.muc}88`;
  const lh = size * 1.08, top = box.y + (box.h - lines.length * lh) / 2 + lh / 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + i * lh, box.w));

  ctx.font = `34px ${font}`; ctx.fillStyle = c.vien;
  ctx.fillText('gieo thiệp xuống đất, hạt sẽ nảy mầm', style === 'meo-den' ? w / 2 - 70 : w / 2, h - 58);
}
