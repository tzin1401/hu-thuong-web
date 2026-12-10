// Vẽ mặt thiệp lên canvas (chỉ chạy ở trình duyệt). Chữ to, tự co cho vừa để đứng xa vẫn đọc được.
import * as THREE from 'three';
import { rng, type Textures } from './kit.ts';

// Thiệp giấy hạt giống mộc: nền kem, mực nâu, viền nét đứt
const C = { nen: '#F4EEDF', muc: '#5A3A2A', vien: '#C9B79A' };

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

export function drawCard(canvas: HTMLCanvasElement, message: string, placeholder: string) {
  const { w, h } = CARD_PX;
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const c = C;
  const rand = rng('hat-giong');
  const font = handFont();

  // nền giấy + đốm/xơ giấy
  ctx.fillStyle = c.nen; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(110,80,50,${0.08 + rand() * 0.18})`;
    ctx.beginPath(); ctx.arc(rand() * w, rand() * h, 1 + rand() * 2.6, 0, Math.PI * 2); ctx.fill();
  }

  // viền nét đứt và trái tim nhỏ
  ctx.strokeStyle = c.vien; ctx.lineWidth = 6; ctx.setLineDash([18, 12]);
  ctx.strokeRect(30, 30, w - 60, h - 60); ctx.setLineDash([]);
  ctx.fillStyle = '#C0141E'; heart(ctx, w / 2, h - 105, 46);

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
  ctx.fillText('gieo thiệp xuống đất, hạt sẽ nảy mầm', w / 2, h - 58);
}

// Chữ hồng viết tay "thank you" trên thẻ treo (nền trong suốt, dán lên thẻ xanh ngọc)
function drawTag(canvas: HTMLCanvasElement) {
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#E2508F'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `64px ${handFont()}`;
  ctx.save(); ctx.translate(128, 128); ctx.rotate(-0.18);
  ctx.fillText('thank', -6, -30); ctx.fillText('you', 18, 34);
  ctx.restore();
}

// Nạp logo, ảnh tem thật và vẽ chữ thẻ treo; ảnh nào lỗi thì bỏ qua (hũ vẫn dựng được với tem trơn)
export async function loadJarTextures(tex: Textures, anisotropy = 8) {
  const load = (url: string) => new THREE.TextureLoader().loadAsync(url).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t;
  }).catch(() => undefined);
  [tex.logo, tex.label] = await Promise.all([load('/brand/logo-640.webp'), load('/brand/tem.webp')]);
  const c = document.createElement('canvas');
  drawTag(c);
  tex.tag = new THREE.CanvasTexture(c);
  tex.tag.colorSpace = THREE.SRGBColorSpace;
}
