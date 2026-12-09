// Dựng 37 file .glb cho trang Tự ghép (§4.3.6, Phụ lục H.1–H.2).
// Chạy: npm run models  → ghi vào public/models
// Đơn vị mét, gốc ở tâm đáy hũ, trục Y hướng lên. Kích thước có [đo] trong H.1/H.2 đang là số tạm.
// shortcut: dùng màu trơn vì máy này chưa có ảnh IMG_0959–1249; có ảnh thì dán texture theo bảng §4.3.6.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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
const M = {
  glass: mat('#ffffff', { transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }),
  lid: mat('#151515', { roughness: 0.55, metalness: 0.3 }),
  cookie: mat('#B9773B', { roughness: 0.85 }),
  chip: mat('#4A2C17', { roughness: 0.7 }),
  shell: ['#F5D76E', '#9CC9E0', '#F2A7B9', '#A9D8A0'].map((c) => mat(c, { roughness: 0.5 })),
  cream: mat('#FFF7EA', { roughness: 0.6 }),
  strawberry: mat('#E58A9A', { roughness: 0.7 }),
  petals: ['#F7C548', '#F28CB1', '#8CC7F2', '#B7E08C'].map((c) => mat(c, { roughness: 0.6 })),
  white: mat('#FFFFFF', { roughness: 0.8 }),
  pink: mat('#F3E3EC', { roughness: 0.8 }),
  rope: mat('#B08A5A', { roughness: 0.9 }),
  paper: mat('#F1E9DA', { roughness: 0.9 }),
  label: mat('#FBF6EC', { roughness: 0.8 }),
  red: mat('#C0141E', { roughness: 0.6 }),
  green: mat('#2F6B3A', { roughness: 0.7 }),
  leaf: mat('#4C8B4F', { roughness: 0.6, side: THREE.DoubleSide }),
  soil: mat('#5B3F2A', { roughness: 1 }),
  seedDots: mat('#5B4636', { roughness: 0.9 }),
  cane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
};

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
    // tạm 5 cái Ø4 cm × 0,7 cm xếp nghiêng [đo, cân]
    const geo = new THREE.CylinderGeometry(0.02, 0.02, 0.007, 20);
    const chip = new THREE.SphereGeometry(0.0022, 6, 4);
    scatter(rand, 5, 0.017).forEach(([x, z], i) => {
      const c = new THREE.Group();
      c.add(mesh(geo, M.cookie));
      for (let k = 0; k < 4; k++) c.add(mesh(chip, M.chip, [(rand() - 0.5) * 0.024, 0.0035, (rand() - 0.5) * 0.024]));
      c.position.set(x, y0 + 0.006 + (i % 3) * 0.007, z);
      c.rotation.set((rand() - 0.5) * 0.9, rand() * Math.PI, (rand() - 0.5) * 0.9);
      g.add(c);
    });
  },
  macaron(g, y0, rand) {
    // 2 cái: 2 vỏ vòm Ø3,4 cm + nhân Ø3,1 cm × 0,4 cm [đo]
    const dome = new THREE.SphereGeometry(0.017, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const fill = new THREE.CylinderGeometry(0.0155, 0.0155, 0.004, 20);
    scatter(rand, 2, 0.019).forEach(([x, z], i) => {
      const m = new THREE.Group();
      const shell = M.shell[Math.floor(rand() * 4)];
      const top = mesh(dome, shell, [0, 0.002, 0]); top.scale.y = 0.45;
      const bottom = mesh(dome, shell, [0, -0.002, 0], [Math.PI, 0, 0]); bottom.scale.y = 0.45;
      m.add(top, bottom, mesh(fill, M.cream));
      m.position.set(x, y0 + 0.011 + i * 0.006, z);
      m.rotation.set((rand() - 0.5) * 0.6, rand() * Math.PI, (rand() - 0.5) * 0.6);
      g.add(m);
    });
  },
  'dau-bong-hoa'(g, y0, rand) {
    // bánh vị dâu dạng khoanh tròn có lỗ + kẹo bông hoa 5 cánh [đo, đếm]
    const ring = new THREE.TorusGeometry(0.0085, 0.0035, 8, 20);
    scatter(rand, 4, 0.012).forEach(([x, z], i) =>
      g.add(mesh(ring, M.strawberry, [x, y0 + 0.005 + (i % 2) * 0.006, z], [Math.PI / 2 + (rand() - 0.5) * 0.8, 0, rand() * Math.PI])));
    const petal = new THREE.SphereGeometry(0.004, 8, 6);
    const center = new THREE.SphereGeometry(0.0025, 8, 6);
    scatter(rand, 6, 0.011).forEach(([x, z], i) => {
      const f = new THREE.Group();
      const color = M.petals[i % 4];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const p = mesh(petal, color, [Math.cos(a) * 0.005, 0, Math.sin(a) * 0.005]);
        p.scale.set(1.2, 0.35, 0.8); p.rotation.y = -a;
        f.add(p);
      }
      const c = mesh(center, M.white); c.scale.y = 0.5; f.add(c);
      f.position.set(x, y0 + 0.016 + (i % 3) * 0.004, z);
      f.rotation.set((rand() - 0.5) * 0.8, rand() * Math.PI, (rand() - 0.5) * 0.8);
      g.add(f);
    });
  },
  marshmallow(g, y0, rand) {
    // tạm 18 viên Ø1,6 cm × 1,3 cm [đếm]
    const geo = new THREE.CylinderGeometry(0.008, 0.008, 0.013, 14);
    scatter(rand, 9, 0.0095).forEach(([x, z], i) => {
      for (let k = 0; k < 2; k++)
        g.add(mesh(geo, (i + k) % 2 ? M.pink : M.white, [x + (rand() - 0.5) * 0.002, y0 + 0.007 + k * 0.014, z + (rand() - 0.5) * 0.002],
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
  if (lid) {
    g.add(mesh(new THREE.CylinderGeometry(MOUTH_R + 0.001, MOUTH_R + 0.001, LID_H, 48), M.lid, [0, BODY_H + NECK_H + LID_H / 2, 0]));
    // dây thừng quấn cổ, tag giấy, tem logo 5 × 5 cm trên một mặt
    g.add(mesh(new THREE.TorusGeometry(MOUTH_R + 0.0015, 0.0015, 8, 48), M.rope, [0, BODY_H + NECK_H / 2, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.018, 0.026, 0.0005), M.paper, [R * 0.63, BODY_H - 0.012, R * 0.83], [0, -Math.PI / 6, 0.2]));
  }
  const apothem = R * Math.cos(Math.PI / 6);
  const label = mesh(new THREE.PlaneGeometry(0.05, 0.05), M.label, [0, BODY_H * 0.45, apothem + 0.0004]);
  g.add(label);
  g.add(mesh(new THREE.PlaneGeometry(0.03, 0.004), M.red, [0, BODY_H * 0.45, apothem + 0.0006]));
  // Lục giác của CylinderGeometry có góc ở trục Z; xoay để mặt phẳng nằm trước tem
  g.children.slice(0, 3).forEach((m) => { m.rotation.y += Math.PI / 6; });
  return g;
}

// Thiệp bên trái, 5 viên đất nén bên phải (H.2)
function extras(g, rand) {
  const card = mesh(new THREE.BoxGeometry(0.0825, 0.003, 0.11), M.paper, [-0.105, 0.0015, 0.01], [0, 0.25, 0]);
  g.add(card);
  const dot = new THREE.SphereGeometry(0.0012, 5, 4);
  for (let k = 0; k < 16; k++) g.add(mesh(dot, M.seedDots, [-0.105 + (rand() - 0.5) * 0.07, 0.003, 0.01 + (rand() - 0.5) * 0.095]));
  const pellet = new THREE.CylinderGeometry(0.0175, 0.0175, 0.009, 20);
  [[0.085, -0.03], [0.1, 0.005], [0.082, 0.04], [0.118, -0.028], [0.12, 0.035]].forEach(([x, z]) => g.add(mesh(pellet, M.soil, [x, 0.0045, z])));
}

function candyCane(rand) {
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0, i * 0.0055, 0));
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push(new THREE.Vector3(-0.007 + Math.cos(a) * 0.007, 0.055 + Math.sin(a) * 0.007, 0)); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0025, 8, false);
  const colors = [], uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const stripe = Math.floor(uv.getX(i) * 24 + uv.getY(i) * 2) % 2;
    const c = new THREE.Color(stripe ? '#C0141E' : '#FFFFFF');
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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

async function write(name, s) {
  const buf = await exporter.parseAsync(s, { binary: true });
  let tris = 0;
  s.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (buf.byteLength > 3 * 1024 * 1024 || tris > 50000) throw new Error(`${name} vượt giới hạn: ${buf.byteLength} byte, ${tris} tam giác`);
  writeFileSync(join(outDir, name), Buffer.from(buf));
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
    extras(g, rand);
  })));
}

results.push(await write('hu_giang-sinh.glb', scene('hu_giang-sinh.glb', (g, rand) => {
  g.add(jar({ lid: true }));
  LAYERS.marshmallow(g, FLOOR, rand);
  LAYERS.marshmallow(g, FLOOR + LAYER_H, rand);
  // 2 kẹo gậy dựng đứng, marshmallow Noel dạng mảnh dẹt (cây thông, ông già Noel) [đo]
  const c1 = candyCane(rand); c1.position.set(-0.015, FLOOR + LAYER_H * 1.6, 0.012); g.add(c1);
  const c2 = candyCane(rand); c2.position.set(0.016, FLOOR + LAYER_H * 1.6, -0.01); g.add(c2);
  const tree = mesh(new THREE.ConeGeometry(0.012, 0.026, 3), M.green, [0.012, FLOOR + LAYER_H * 2.4, 0.018]); tree.scale.z = 0.3; g.add(tree);
  const santa = mesh(new THREE.ConeGeometry(0.009, 0.022, 12), M.red, [-0.016, FLOOR + LAYER_H * 2.35, -0.016]); santa.scale.z = 0.35; g.add(santa);
  extras(g, rand);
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
