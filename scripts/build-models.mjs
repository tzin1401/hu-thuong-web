// Dựng 37 file .glb cho trang Tự ghép (§4.3.6, Phụ lục H.1–H.2).
// Chạy: npm run models  → ghi vào public/models
// Đơn vị mét, gốc ở tâm đáy hũ, trục Y hướng lên. Kích thước có [đo] trong H.1/H.2 đang là số tạm.
// Bề mặt món lấy từ ảnh thật của nhóm (scripts/textures, cắt bằng prep-textures.mjs).
// shortcut: món là khối đơn giản dán ảnh chụp từ trên xuống; muốn sần 3D thật thì thay bằng bản quét (§4.3.6 cách B).
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

// GLTFExporter cần FileReader của trình duyệt
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onload?.({ target: this }); this.onloadend?.(); }); }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;
      this.onload?.({ target: this }); this.onloadend?.();
    });
  }
};

// GLTFExporter ghi ảnh qua OffscreenCanvas; Node không có nên tự nén bằng sharp
globalThis.ImageData ??= class { constructor(data, width, height) { Object.assign(this, { data, width, height }); } };
let encodeQueue = Promise.resolve();
globalThis.OffscreenCanvas ??= class {
  constructor(w, h) { this.width = w; this.height = h; }
  getContext() { const c = this; return { translate() {}, scale() {}, putImageData(img) { c.img = img; } }; }
  // nén lần lượt theo thứ tự gọi, để thứ tự ảnh trong file .glb (và mã phiên bản) không đổi giữa các lần chạy
  convertToBlob(opt) { const p = encodeQueue.then(() => this.encode(opt)); encodeQueue = p.catch(() => {}); return p; }
  async encode({ type }) {
    const { data, width, height } = this.img;
    const img = sharp(Buffer.from(data.buffer), { raw: { width, height, channels: 4 } });
    const buf = type === 'image/png' ? await img.png({ compressionLevel: 9, palette: true }).toBuffer() : await img.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    return new Blob([buf], { type });
  }
};

// Ảnh thật → texture (đã lật dọc sẵn vì UV của three.js tính từ đáy ảnh). Trả kèm màu trung bình để tô mặt bên.
const TEX_DIR = join(import.meta.dirname, 'textures');
const texCache = new Map();
async function loadTex(name) {
  const file = join(TEX_DIR, name);
  const png = name.endsWith('.png');
  const { data, info } = await sharp(file).flip().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const t = new THREE.DataTexture(new Uint8Array(data), info.width, info.height, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = png ? 'image/png' : 'image/jpeg';
  t.needsUpdate = true;
  // màu trung bình vùng giữa ảnh, bỏ điểm trong suốt
  let r = 0, g = 0, b = 0, n = 0;
  const { width: w, height: h } = info;
  for (let y = h * 0.3 | 0; y < h * 0.7; y++) for (let x = w * 0.3 | 0; x < w * 0.7; x++) {
    const i = (y * w + x) * 4;
    if (data[i + 3] < 128) continue;
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  const avg = new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
  texCache.set(name, { tex: t, avg });
}
const T = (name) => texCache.get(name);
await Promise.all(['banh-dau.jpg', 'cookie-bo.jpg', 'cookie-matcha.jpg', 'cookie-socola.jpg', 'hoa-cam.png', 'hoa-hong.png', 'hoa-vang.png', 'hoa-xanh.png',
  'macaron-hong.jpg', 'macaron-la.jpg', 'macaron-vang.jpg', 'macaron-xanh.jpg', 'noel-cay-thong.png', 'noel-chiec-tat.png', 'noel-ong-gia.png',
  'tem.jpg', 'thiep.jpg', 'vien-dat.jpg'].map(loadTex));

// UV phẳng nhìn từ trên xuống: ảnh chụp từ trên của món phủ đúng lên mặt trên
function planarUV(geo, r, axes = ['x', 'z']) {
  const pos = geo.attributes.position, uv = [];
  for (let i = 0; i < pos.count; i++) {
    const a = pos['get' + axes[0].toUpperCase()](i), b = pos['get' + axes[1].toUpperCase()](i);
    uv.push(0.5 + a / (2 * r), 0.5 - b / (2 * r));
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// ----- Kích thước (H.1) -----
const R = 0.045;          // tâm đến góc lục giác
const H_TOTAL = 0.110;
const LID_H = 0.014;      // [đo]
const NECK_H = 0.008;     // [đo]
const BODY_H = H_TOTAL - LID_H - NECK_H;
const MOUTH_R = 0.035;
const WALL = 0.003, FLOOR = 0.004; // [đo]
const R_IN = R - WALL - 0.002;     // chừa khe để món không xuyên thành
const FILL_H = BODY_H - FLOOR;
const LAYER_H = FILL_H / 3;

const ORDER = ['cookie', 'dau-bong-hoa', 'macaron', 'marshmallow', 'do-rieng'];

// ----- Vật liệu -----
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
const texMat = (name, o = {}) => new THREE.MeshStandardMaterial({ map: T(name).tex, roughness: 0.75, metalness: 0, ...o });
const sideMat = (name, o = {}) => mat(T(name).avg.clone().multiplyScalar(0.92), { roughness: 0.8, ...o });
const COOKIES = ['cookie-bo.jpg', 'cookie-matcha.jpg', 'cookie-socola.jpg'];
const SHELLS = ['macaron-vang.jpg', 'macaron-xanh.jpg', 'macaron-hong.jpg', 'macaron-la.jpg'];
const FLOWERS = ['hoa-cam.png', 'hoa-hong.png', 'hoa-vang.png', 'hoa-xanh.png'];
const M = {
  // thủy tinh: khúc xạ thật trên web (KHR_materials_transmission), máy không hỗ trợ thì dùng độ trong suốt
  glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, ior: 1.5, thickness: 0.003, roughness: 0.04, metalness: 0,
    transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 }),
  lid: mat('#121212', { roughness: 0.45, metalness: 0.55 }),
  cookie: COOKIES.map((n) => [sideMat(n, { roughness: 0.9 }), texMat(n, { roughness: 0.9 }), texMat(n, { roughness: 0.9 })]),
  shell: SHELLS.map((n) => ({ top: texMat(n, { roughness: 0.65 }), foot: sideMat(n, { roughness: 0.95 }) })),
  cream: mat('#FFF4E0', { roughness: 0.55 }),
  strawberry: (() => { const m = texMat('banh-dau.jpg', { roughness: 0.85 }); return m; })(),
  flower: FLOWERS.map((n) => [texMat(n, { roughness: 0.7 }), sideMat(n, { roughness: 0.75 })]),
  white: mat('#FFFDF8', { roughness: 0.7 }),
  pastel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
  rope: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  paper: mat('#EFE6D2', { roughness: 0.9 }),
  label: texMat('tem.jpg', { roughness: 0.5 }),
  card: [mat('#F4F1EA', { roughness: 0.95 }), texMat('thiep.jpg', { roughness: 0.95 })],
  noel: ['noel-ong-gia.png', 'noel-cay-thong.png', 'noel-chiec-tat.png'].map((n) => texMat(n, { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 })),
  leaf: mat('#4C8B4F', { roughness: 0.6, side: THREE.DoubleSide }),
  green: mat('#2F6B3A', { roughness: 0.7 }),
  soil: mat('#4E3626', { roughness: 1 }),
  pellet: [sideMat('vien-dat.jpg', { roughness: 1 }), texMat('vien-dat.jpg', { roughness: 1 }), texMat('vien-dat.jpg', { roughness: 1 })],
  cane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }),
};

// Tô sọc bằng màu đỉnh (dây thừng xoắn, kẹo gậy, marshmallow xoắn)
function stripes(geo, colors, along = 24, twist = 2) {
  const out = [], uv = geo.attributes.uv;
  const cs = colors.map((c) => new THREE.Color(c));
  for (let i = 0; i < uv.count; i++) {
    const c = cs[Math.floor(uv.getX(i) * along + uv.getY(i) * twist) % cs.length];
    out.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return geo;
}

// ----- Ngẫu nhiên cố định theo tên file -----
function rng(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

// Điểm (x, z) có nằm trong lục giác bán kính r không (góc lục giác nằm trên trục X)
function inHex(x, z, r) {
  const ax = Math.abs(x), az = Math.abs(z);
  const apothem = r * Math.cos(Math.PI / 6);
  return az <= apothem && ax * apothem + az * r / 2 <= r * apothem;
}

// Rải n điểm trong lục giác, mỗi món cần bán kính rr để không chạm thành
function scatter(rand, n, rr) {
  const pts = [];
  for (let tries = 0; pts.length < n && tries < 4000; tries++) {
    const x = (rand() * 2 - 1) * R_IN, z = (rand() * 2 - 1) * R_IN;
    if (!inHex(x, z, R_IN - rr)) continue;
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < rr * 1.1)) continue;
    pts.push([x, z]);
  }
  while (pts.length < n) pts.push([0, 0]);
  return pts;
}

const mesh = (geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.rotation.set(...rot);
  return m;
};

// ----- Các món, mỗi hàm dựng 1 phần (1/3 hũ) trong khoảng y0 → y0 + LAYER_H -----
const LAYERS = {
  cookie(g, y0, rand) {
    // 5 cái Ø4 cm × 0,7 cm xếp nghiêng [đo, cân]; mặt trên và dưới là ảnh chụp thật, 3 vị xen kẽ
    const geo = new THREE.CylinderGeometry(0.02, 0.0195, 0.007, 28);
    scatter(rand, 5, 0.017).forEach(([x, z], i) => {
      const c = new THREE.Mesh(geo, M.cookie[Math.floor(rand() * 3)]);
      c.position.set(x, y0 + 0.006 + (i % 3) * 0.007, z);
      c.rotation.set((rand() - 0.5) * 0.9, rand() * Math.PI, (rand() - 0.5) * 0.9);
      g.add(c);
    });
  },
  macaron(g, y0, rand) {
    // 2 cái: 2 vỏ vòm Ø3,4 cm (ảnh thật) + chân bánh sần + nhân kem [đo]
    const dome = planarUV(new THREE.SphereGeometry(0.017, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.0175);
    const foot = new THREE.CylinderGeometry(0.0172, 0.0168, 0.0025, 28);
    const fill = new THREE.CylinderGeometry(0.0155, 0.0155, 0.004, 24);
    scatter(rand, 2, 0.019).forEach(([x, z], i) => {
      const m = new THREE.Group();
      const s = M.shell[Math.floor(rand() * 4)];
      const top = mesh(dome, s.top, [0, 0.0045, 0]); top.scale.y = 0.42;
      const bottom = mesh(dome, s.top, [0, -0.0045, 0], [Math.PI, 0, 0]); bottom.scale.y = 0.42;
      m.add(top, bottom, mesh(foot, s.foot, [0, 0.0033, 0]), mesh(foot, s.foot, [0, -0.0033, 0]), mesh(fill, M.cream));
      m.position.set(x, y0 + 0.013 + i * 0.006, z);
      m.rotation.set((rand() - 0.5) * 0.6, rand() * Math.PI, (rand() - 0.5) * 0.6);
      g.add(m);
    });
  },
  'dau-bong-hoa'(g, y0, rand) {
    // bánh vị dâu khoanh tròn có lỗ (ảnh thật phủ từ trên) + kẹo bông hoa 5 cánh (ảnh thật từng màu) [đo, đếm]
    const ring = planarUV(new THREE.TorusGeometry(0.0085, 0.0038, 10, 24), 0.0125, ['x', 'y']);
    scatter(rand, 4, 0.012).forEach(([x, z], i) =>
      g.add(mesh(ring, M.strawberry, [x, y0 + 0.005 + (i % 2) * 0.006, z], [Math.PI / 2 + (rand() - 0.5) * 0.8, 0, rand() * Math.PI])));
    const shape = new THREE.Shape();
    for (let k = 0; k <= 60; k++) {
      const a = (k / 60) * Math.PI * 2, r = 0.0062 + 0.0018 * Math.cos(5 * a);
      k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const flower = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 4 });
    planarUV(flower, 0.0088, ['x', 'y']);
    flower.center();
    scatter(rand, 6, 0.011).forEach(([x, z], i) => {
      const f = mesh(flower, M.flower[i % 4], [x, y0 + 0.016 + (i % 3) * 0.004, z]);
      f.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.8, (rand() - 0.5) * 0.8, rand() * Math.PI);
      g.add(f);
    });
  },
  marshmallow(g, y0, rand) {
    // tạm 18 viên Ø1,6 cm × 1,3 cm: viên trắng xen viên xoắn màu pastel [đếm]
    const plain = new THREE.CylinderGeometry(0.008, 0.008, 0.013, 16);
    const twist = stripes(new THREE.CylinderGeometry(0.008, 0.008, 0.013, 24, 4), ['#F6C9D8', '#FFFDF8', '#BFE3F5', '#FBEFB4'], 4, 3);
    scatter(rand, 9, 0.0095).forEach(([x, z], i) => {
      for (let k = 0; k < 2; k++)
        g.add(mesh((i + k) % 3 ? plain : twist, (i + k) % 3 ? M.white : M.pastel,
          [x + (rand() - 0.5) * 0.002, y0 + 0.007 + k * 0.014, z + (rand() - 0.5) * 0.002],
          [(rand() - 0.5) * 0.7, rand() * Math.PI, (rand() - 0.5) * 0.7]));
    });
  },
  // Ô đồ riêng: không có khối (H.2)
  'do-rieng'() {},
};

// ----- Hũ -----
function jar({ lid = true }) {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(R, R, BODY_H, 6, 1, true);
  g.add(mesh(body, M.glass, [0, BODY_H / 2, 0]));
  const inner = new THREE.CylinderGeometry(R - WALL, R - WALL, BODY_H - FLOOR, 6, 1, true);
  g.add(mesh(inner, M.glass, [0, FLOOR + (BODY_H - FLOOR) / 2, 0]));
  g.add(mesh(new THREE.CylinderGeometry(R, R, FLOOR, 6), M.glass, [0, FLOOR / 2, 0]));
  // vai hũ: nắp lục giác trên thân, chừa miệng tròn
  const shoulder = new THREE.RingGeometry(MOUTH_R, R, 6, 1);
  g.add(mesh(shoulder, M.glass, [0, BODY_H, 0], [-Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(MOUTH_R, MOUTH_R, NECK_H, 32, 1, true), M.glass, [0, BODY_H + NECK_H / 2, 0]));
  // Lục giác của CylinderGeometry có góc ở trục Z; xoay để mặt phẳng nằm trước tem
  g.children.slice(0, 3).forEach((m) => { m.rotation.y += Math.PI / 6; });
  if (lid) {
    const lidY = BODY_H + NECK_H + LID_H / 2;
    g.add(mesh(new THREE.CylinderGeometry(MOUTH_R + 0.0012, MOUTH_R + 0.0012, LID_H, 64), M.lid, [0, lidY, 0]));
    // gờ nắp bo tròn
    g.add(mesh(new THREE.TorusGeometry(MOUTH_R + 0.0004, 0.0009, 8, 64), M.lid, [0, lidY + LID_H / 2, 0], [Math.PI / 2, 0, 0]));
    // dây thừng xoắn quấn 2 vòng ở cổ + nơ 2 quai + 2 đuôi, tag giấy
    const twine = (geo) => stripes(geo, ['#B8915C', '#9A7442', '#C9A774'], 90, 1);
    const ropeY = BODY_H + NECK_H / 2;
    for (const dy of [-0.0016, 0.0016])
      g.add(mesh(twine(new THREE.TorusGeometry(MOUTH_R + 0.0016, 0.0013, 8, 96)), M.rope, [0, ropeY + dy, 0], [Math.PI / 2, 0, 0]));
    const knot = new THREE.Vector3(MOUTH_R * 0.55, ropeY, MOUTH_R * 0.85);
    const ang = Math.atan2(knot.x, knot.z);
    const bow = new THREE.Group();
    bow.position.copy(knot); bow.rotation.y = ang;
    for (const side of [-1, 1]) {
      const loop = mesh(twine(new THREE.TorusGeometry(0.0085, 0.0012, 8, 40)), M.rope, [side * 0.0085, 0.002, 0.002], [0, 0, side * 0.35]);
      loop.scale.set(1, 0.55, 1); bow.add(loop);
      const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.002), new THREE.Vector3(side * 0.006, -0.012, 0.004), new THREE.Vector3(side * 0.01, -0.026, 0.003)]);
      bow.add(mesh(twine(new THREE.TubeGeometry(tail, 24, 0.0012, 6)), M.rope));
    }
    bow.add(mesh(new THREE.SphereGeometry(0.0022, 10, 8), M.rope, [0, 0, 0.002]));
    const tag = mesh(new THREE.BoxGeometry(0.016, 0.022, 0.0004), M.paper, [0.012, -0.03, 0.004], [0, 0.2, 0.25]);
    bow.add(tag);
    g.add(bow);
  }
  // tem logo thật trên một mặt lục giác (mặt rộng R = 4,5 cm)
  const apothem = R * Math.cos(Math.PI / 6);
  g.add(mesh(new THREE.PlaneGeometry(0.042, 0.042), M.label, [0, BODY_H * 0.47, apothem + 0.0004]));
  return g;
}

// Thiệp bên trái (mặt trên là ảnh thiệp thật), 5 viên đất nén bên phải (ảnh viên đất thật) (H.2)
function extras(g) {
  const card = new THREE.BoxGeometry(0.11, 0.003, 0.0825);
  g.add(mesh(card, [M.card[0], M.card[0], M.card[1], M.card[0], M.card[0], M.card[0]], [-0.11, 0.0015, 0.01], [0, 0.25, 0]));
  const pellet = new THREE.CylinderGeometry(0.0175, 0.017, 0.009, 28);
  [[0.085, -0.03], [0.1, 0.005], [0.082, 0.04], [0.118, -0.028], [0.12, 0.035]].forEach(([x, z], i) => g.add(mesh(pellet, M.pellet, [x, 0.0045, z], [0, i * 1.3, 0])));
}

// Marshmallow Noel (ông già Noel, cây thông, chiếc tất): ảnh cắt viền xếp 5 lớp để có độ dày
function noel(kind, w, h, thick = 0.008) {
  const g = new THREE.Group();
  const plane = new THREE.PlaneGeometry(w, h);
  for (let k = 0; k < 5; k++) g.add(mesh(plane, M.noel[kind], [0, 0, -thick / 2 + (k * thick) / 4]));
  return g;
}

function candyCane(rand) {
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0, i * 0.0055, 0));
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push(new THREE.Vector3(-0.007 + Math.cos(a) * 0.007, 0.055 + Math.sin(a) * 0.007, 0)); }
  const geo = stripes(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0025, 10, false), ['#C0141E', '#FFFFFF'], 24, 2);
  return mesh(geo, M.cane, [0, 0, 0], [0, rand() * Math.PI, 0]);
}

function scene(name, build) {
  const s = new THREE.Scene();
  const g = new THREE.Group();
  g.name = name;
  build(g, rng(name));
  s.add(g);
  return s;
}

const exporter = new GLTFExporter();
const outDir = join(import.meta.dirname, '..', 'public', 'models');
mkdirSync(outDir, { recursive: true });

const versionHash = createHash('sha256');
async function write(name, s) {
  const buf = await exporter.parseAsync(s, { binary: true });
  let tris = 0;
  s.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (buf.byteLength > 3 * 1024 * 1024 || tris > 50000) throw new Error(`${name} vượt giới hạn: ${buf.byteLength} byte, ${tris} tam giác`);
  writeFileSync(join(outDir, name), Buffer.from(buf));
  versionHash.update(name).update(new Uint8Array(buf));
  return { name, kb: Math.round(buf.byteLength / 1024), tris };
}

// 35 tổ hợp 3 ô từ 5 lựa chọn, không tính thứ tự
const combos = [];
for (let a = 0; a < 5; a++) for (let b = a; b < 5; b++) for (let c = b; c < 5; c++) combos.push([ORDER[a], ORDER[b], ORDER[c]]);
console.assert(combos.length === 35, 'phải có 35 tổ hợp');

const results = [];
for (const o of combos) {
  const name = `hu_${o.join('_')}.glb`;
  results.push(await write(name, scene(name, (g, rand) => {
    g.add(jar({ lid: true }));
    o.forEach((code, i) => LAYERS[code](g, FLOOR + i * LAYER_H, rand));
    extras(g);
  })));
}

results.push(await write('hu_giang-sinh.glb', scene('hu_giang-sinh.glb', (g, rand) => {
  g.add(jar({ lid: true }));
  LAYERS.marshmallow(g, FLOOR, rand);
  LAYERS.marshmallow(g, FLOOR + LAYER_H, rand);
  // 2 kẹo gậy dựng đứng, marshmallow Noel dạng mảnh dẹt (cây thông, ông già Noel) [đo]
  const c1 = candyCane(rand); c1.position.set(-0.015, FLOOR + LAYER_H * 0.85, 0.012); g.add(c1);
  const c2 = candyCane(rand); c2.position.set(0.016, FLOOR + LAYER_H * 0.85, -0.01); g.add(c2);
  const tree = noel(1, 0.028, 0.032); tree.position.set(0.013, FLOOR + LAYER_H * 2.45, 0.014); tree.rotation.set(-0.15, 0.4, 0.1); g.add(tree);
  const santa = noel(0, 0.026, 0.03); santa.position.set(-0.015, FLOOR + LAYER_H * 2.4, -0.012); santa.rotation.set(-0.1, -0.5, -0.12); g.add(santa);
  const sock = noel(2, 0.024, 0.026); sock.position.set(0.0, FLOOR + LAYER_H * 2.2, 0.024); sock.rotation.set(-0.3, 0, 0.2); g.add(sock);
  extras(g);
})));

results.push(await write('hu_chau-cay.glb', scene('hu_chau-cay.glb', (g, rand) => {
  g.add(jar({ lid: false }));
  const soilH = FILL_H * 0.62;
  g.add(mesh(new THREE.CylinderGeometry(R - WALL - 0.0005, R - WALL - 0.0005, soilH, 6), M.soil, [0, FLOOR + soilH / 2, 0], [0, Math.PI / 6, 0]));
  // cây non: thân + lá đôi (mô hình tự dựng, không lấy từ nguồn ngoài)
  const top = FLOOR + soilH;
  [[0, 0, 0.05], [0.014, 0.01, 0.035], [-0.012, -0.008, 0.03]].forEach(([x, z, h]) => {
    g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0016, h, 6), M.green, [x, top + h / 2, z], [(rand() - 0.5) * 0.15, 0, (rand() - 0.5) * 0.15]));
    for (const side of [-1, 1]) {
      const leaf = mesh(new THREE.SphereGeometry(0.009, 10, 6), M.leaf, [x + side * 0.008, top + h, z]);
      leaf.scale.set(1, 0.18, 0.55); leaf.rotation.z = side * 0.45; g.add(leaf);
    }
  });
})));

console.table(results);

// Mã phiên bản theo nội dung file: đổi mô hình thì đường dẫn đổi, trình duyệt không dùng bản cũ trong bộ nhớ đệm
const version = versionHash.digest('hex').slice(0, 10);
writeFileSync(join(import.meta.dirname, '..', 'src', 'lib', 'models-version.ts'),
  `// Tự sinh bởi scripts/build-models.mjs, không sửa tay.\nexport const MODELS_VERSION = '${version}';\n`);
console.log('MODELS_VERSION =', version);
