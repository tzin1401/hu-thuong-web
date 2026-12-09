// Cắt ảnh thật của nhóm thành texture cho mô hình 3D (§4.3.6, cách A).
// Chạy: PHOTO_DIR="/đường/dẫn/File Hình ảnh " node scripts/prep-textures.mjs  → ghi vào scripts/textures
// Kết quả được commit, nên build-models.mjs chạy được mà không cần thư mục ảnh gốc.
import sharp from 'sharp';
import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.env.PHOTO_DIR;
if (!SRC) throw new Error('Cần PHOTO_DIR trỏ tới thư mục ảnh gốc');
const OUT = join(import.meta.dirname, 'textures');
mkdirSync(OUT, { recursive: true });
const files = readdirSync(SRC);
const find = (id) => {
  const f = files.find((n) => n.startsWith(id) && !n.includes(' 2.'));
  if (!f) throw new Error('Không thấy ảnh ' + id);
  return join(SRC, f);
};

// Tìm vật thể trên nền bìa giấy: điểm ảnh khác màu nền (lấy ở viền ảnh) và không phải bóng đổ.
async function locate(file, { minSat = 0.08, dark = false } = {}) {
  const W = 400;
  const { data, info } = await sharp(file).rotate().resize(W).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const px = (x, y) => { const i = (y * w + x) * c; return [data[i], data[i + 1], data[i + 2]]; };
  const border = [];
  for (let x = 0; x < w; x += 4) border.push(px(x, h - 1), px(x, Math.floor(h * 0.75)));
  const bg = [0, 1, 2].map((k) => border.map((p) => p[k]).sort((a, b) => a - b)[border.length >> 1]);
  const bgSum = bg[0] + bg[1] + bg[2];
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = px(x, y), sum = p[0] + p[1] + p[2] + 1;
    // khác sắc độ so với nền; bóng đổ (tối hơn nền nhiều) bị loại trừ khi vật không tối màu
    const chroma = Math.hypot(p[0] / sum - bg[0] / bgSum, p[1] / sum - bg[1] / bgSum, p[2] / sum - bg[2] / bgSum);
    const bright = sum / bgSum;
    if (!dark && bright < 0.8) continue;
    if (chroma > minSat || bright > 1.25 || (dark && bright < 0.6)) mask[y * w + x] = 1;
  }
  // giữ mảng liền lớn nhất (chính là món), bỏ vệt giấy, mép hộp
  const label = new Int32Array(w * h); let best = 0, bestN = 0, id = 0;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || label[i]) continue;
    id++; let n = 0; const stack = [i]; label[i] = id;
    while (stack.length) {
      const j = stack.pop(); n++;
      const x = j % w, y = (j / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, k = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && mask[k] && !label[k]) { label[k] = id; stack.push(k); }
      }
    }
    if (n > bestN) { bestN = n; best = id; }
  }
  const xs = [], ys = [];
  for (let i = 0; i < w * h; i++) if (label[i] === best) { xs.push(i % w); ys.push((i / w) | 0); }
  if (xs.length < 50) throw new Error('Không tìm thấy vật trong ' + file);
  const q = (a, t) => a.sort((m, n) => m - n)[Math.floor(a.length * t)];
  const s = (await sharp(file).rotate().metadata());
  const [ow, oh] = s.orientation >= 5 ? [s.height, s.width] : [s.width, s.height];
  const k = ow / w;
  const box = [q(xs, 0.01), q(ys, 0.01), q(xs, 0.99), q(ys, 0.99)].map((v) => v * k);
  return { box, ow, oh, bg };
}

// Cắt hình vuông quanh vật, tô trong suốt ngoài hình tròn (bánh, vỏ macaron, viên đất)
async function disc(id, name, opt = {}) {
  const file = find(id);
  const { box, ow, oh } = await locate(file, opt);
  const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
  const r = Math.max(box[2] - box[0], box[3] - box[1]) / 2 * (opt.zoom ?? 0.96);
  const left = Math.max(0, Math.round(cx - r)), top = Math.max(0, Math.round(cy - r));
  const size = Math.min(Math.round(r * 2), ow - left, oh - top);
  await sharp(file).rotate().extract({ left, top, width: size, height: size }).resize(256, 256).jpeg({ quality: 82 }).toFile(join(OUT, name + '.jpg'));
  return name;
}

// Cắt vật có hình dạng tự do (hoa, ông già Noel, cây thông): nền thành trong suốt
async function cutout(id, name, opt = {}) {
  const file = find(id);
  const { box, ow, oh, bg } = await locate(file, opt);
  const pad = (box[2] - box[0]) * 0.06;
  const left = Math.max(0, Math.round(box[0] - pad)), top = Math.max(0, Math.round(box[1] - pad));
  const width = Math.min(Math.round(box[2] - box[0] + pad * 2), ow - left), height = Math.min(Math.round(box[3] - box[1] + pad * 2), oh - top);
  const S = 256;
  const { data } = await sharp(file).rotate().extract({ left, top, width, height }).resize(S, S, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bgSum = bg[0] + bg[1] + bg[2];
  const mask = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], sum = r + g + b + 1;
    const chroma = Math.hypot(r / sum - bg[0] / bgSum, g / sum - bg[1] / bgSum, b / sum - bg[2] / bgSum);
    mask[i] = chroma > (opt.minSat ?? 0.08) || sum / bgSum > 1.25 ? 255 : 0;
  }
  // làm mềm viền 1 điểm ảnh
  for (let i = 0; i < S * S; i++) data[i * 4 + 3] = mask[i];
  await sharp(data, { raw: { width: S, height: S, channels: 4 } }).blur(0.6).png({ compressionLevel: 9, palette: true }).toFile(join(OUT, name + '.png'));
  return name;
}

// Cắt theo khung cố định (tỉ lệ 0–1 của ảnh), dùng cho tem và thiệp chụp chính diện
async function frame(file, name, [x0, y0, x1, y1], size = [512, 512]) {
  const m = await sharp(file).rotate().metadata();
  const [w, h] = m.orientation >= 5 ? [m.height, m.width] : [m.width, m.height];
  await sharp(file).rotate().extract({ left: Math.round(x0 * w), top: Math.round(y0 * h), width: Math.round((x1 - x0) * w), height: Math.round((y1 - y0) * h) })
    .resize(...size, { fit: 'fill' }).jpeg({ quality: 85 }).toFile(join(OUT, name + '.jpg'));
  return name;
}

const done = await Promise.all([
  disc('IMG_1042', 'cookie-bo'),
  disc('IMG_1052', 'cookie-matcha', { dark: true }),
  disc('IMG_1053', 'cookie-socola', { dark: true }),
  frame(find('IMG_1195'), 'macaron-vang', [0.28, 0.39, 0.70, 0.605], [256, 256]),
  disc('IMG_1166', 'macaron-xanh'),
  disc('IMG_1179', 'macaron-hong'),
  disc('IMG_1183', 'macaron-la'),
  disc('IMG_1039', 'banh-dau'),
  frame(find('IMG_1059'), 'vien-dat', [0.305, 0.36, 0.675, 0.555], [256, 256]),
  cutout('IMG_1020', 'hoa-cam'),
  cutout('IMG_1025', 'hoa-xanh'),
  cutout('IMG_1032', 'hoa-vang'),
  cutout('IMG_1037', 'hoa-hong'),
  cutout('IMG_0989', 'noel-ong-gia'),
  cutout('IMG_1002', 'noel-cay-thong'),
  cutout('IMG_1008', 'noel-chiec-tat'),
  frame(join(SRC, '4x5_1080x1350', 'hu-thuong_04_set-hu-trong_4x5.jpg'), 'tem', [0.58, 0.497, 0.815, 0.69], [512, 512]),
  frame(find('IMG_4977'), 'thiep', [0.26, 0.5, 0.92, 0.84], [512, 384]),
]);
console.log('Đã ghi', done.length, 'texture vào', OUT);
