// Kích thước, vật liệu và hàm tiện ích chung cho mô hình 3D hũ (trình xem trực tiếp, AR và scripts/build-models.mjs).
// Đơn vị mét, gốc ở tâm đáy hũ, trục Y hướng lên, mặt trước hũ nhìn về +Z.
// Chỉ dùng cú pháp TypeScript "xóa được" để Node chạy thẳng file .ts (npm run models).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ----- Kích thước hũ lục giác 480 ml (catalog: cao 11 cm gồm nắp, miệng 7 cm) -----
export const R = 0.045; // tâm → góc lục giác
export const CORNER = 0.0065; // bo tròn cạnh đứng
export const BODY_H = 0.08;
export const SHOULDER_H = 0.0095;
export const NECK_H = 0.0075;
export const MOUTH_R = 0.035;
export const WALL = 0.003;
export const FLOOR = 0.005;
export const LID_R = MOUTH_R + 0.0024;
export const LID_H = 0.013;
export const NECK_Y = BODY_H + SHOULDER_H; // chân cổ hũ
export const TOP_Y = NECK_Y + NECK_H; // miệng hũ
export const R_IN = R - WALL - 0.0016; // vùng xếp món, chừa khe để không xuyên thành
export const FILL_TOP = BODY_H + 0.003;
export const LAYER_H = (FILL_TOP - FLOOR) / 3;
export const APOTHEM = R * Math.cos(Math.PI / 6);

export type Quality = 'live' | 'export';

// ----- Ngẫu nhiên cố định theo chuỗi, để cùng cấu hình luôn ra cùng cách xếp -----
export function rng(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
export type Rand = ReturnType<typeof rng>;
export const jitter = (rand: Rand, amount: number) => (rand() * 2 - 1) * amount;

// Điểm (x, z) có nằm trong lục giác góc ở các hướng k·60° không
export function inHex(x: number, z: number, r: number) {
  const ax = Math.abs(x), az = Math.abs(z);
  const apothem = r * Math.cos(Math.PI / 6);
  return az <= apothem && ax * apothem + (az * r) / 2 <= r * apothem;
}

// Lục giác bo góc (góc ở 0°, 60°…, mặt phẳng ở 30°, 90° = mặt trước)
export function roundedHexShape(r: number, rc: number) {
  const s = new THREE.Shape();
  const d = r - rc / Math.sin(Math.PI / 3);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    s.absarc(d * Math.cos(a), d * Math.sin(a), rc, a - Math.PI / 6, a + Math.PI / 6, false);
  }
  s.closePath();
  return s;
}

// n điểm cách đều theo chu vi lục giác bo góc, tính trong mặt phẳng XZ (z = y của Shape)
export function hexRing(r: number, rc: number, n: number): [number, number][] {
  return roundedHexShape(r, rc).getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.y]);
}

// Nối các vòng điểm (cùng số điểm) thành mặt, vòng khép kín
export function loft(rings: [number, number, number][][]) {
  const n = rings[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const ring of rings) for (const p of ring) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), c = (i + 1) * n + j, d = (i + 1) * n + ((j + 1) % n);
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Gộp nhiều khối nhỏ (hạt socola, cốm màu…) thành 1 lưới có màu theo đỉnh: ít lưới hơn, vẽ nhanh hơn
// color bỏ trống thì giữ màu theo đỉnh sẵn có của khối (đã paint)
export function mergeColored(parts: { geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation; matrix?: THREE.Matrix4 }[]) {
  const geos = parts.map(({ geo, color, matrix }) => {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(matrix ?? new THREE.Matrix4());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && color === undefined)) g.deleteAttribute(k);
    if (color === undefined) return g;
    const c = new THREE.Color(color);
    const cols = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i += 3) { cols[i] = c.r; cols[i + 1] = c.g; cols[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  });
  return mergeGeometries(geos)!;
}

// Màu HSL viết theo sRGB (mặc định của three.js là không gian tuyến tính, làm màu bị nhạt)
export const hsl = (c: THREE.Color, h: number, s: number, l: number) => c.setHSL(h, s, Math.min(1, Math.max(0, l)), THREE.SRGBColorSpace);

export const mat4 = (pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale));

export function mesh(geo: THREE.BufferGeometry, material: THREE.Material, pos: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Tô màu theo đỉnh bằng hàm (x, y, z) → màu: dùng cho bánh cháy cạnh, đất, xơ dừa
export function paint(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, out: THREE.Color) => void) {
  const p = g.attributes.position, c = new THREE.Color();
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    fn(p.getX(i), p.getY(i), p.getZ(i), c);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

// ----- Vật liệu -----
export function createMaterials(quality: Quality) {
  const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  const phys = (color: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  // Kính mỏng như hũ thật: thân gần như không màu, chỉ cộng thêm phản chiếu môi trường (sáng ở cạnh, tối giữa mặt kính).
  // Pha trộn "cộng": màu ra = phản chiếu + nền × (1 − alpha), nên phản chiếu không bị alpha làm mờ như trong suốt thường.
  // (Chế độ khúc xạ transmission của three làm nền sau kính sáng đục lên.) File AR vẫn dùng trong suốt thường để iPhone (USDZ) đọc được.
  const glass = quality === 'live'
    ? phys('#000000', {
      transparent: true, opacity: 0.06, depthWrite: false, roughness: 0.04, ior: 1.5, specularIntensity: 1,
      clearcoat: 0.5, clearcoatRoughness: 0.05, envMapIntensity: 0.75,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    : std('#f4fbf7', { transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.1, depthWrite: false });
  return {
    glass,
    lid: phys('#141414', { roughness: 0.38, metalness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    lidInner: std('#d9d4cc', { roughness: 0.5, metalness: 0.4 }),
    vertex: std('#ffffff', { vertexColors: true, roughness: 0.75 }),
    vertexGloss: std('#ffffff', { vertexColors: true, roughness: 0.32 }),
    chocolate: std('#3b2012', { roughness: 0.42 }),
    macaron: ['#F4A7B9', '#A8DCC4', '#F6DC7A', '#C9B3E6', '#F7C08A'].map((c) => phys(c, { roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') })),
    macaronFeet: ['#F8C3CF', '#C6E9D8', '#F9E8A8', '#DDCDEF', '#FAD5B0'].map((c) => std(c, { roughness: 0.9 })),
    cream: std('#FFF6E8', { roughness: 0.5 }),
    biscuit: std('#E3B271', { roughness: 0.85 }),
    icing: phys('#F28FA8', { roughness: 0.28, clearcoat: 0.5 }),
    candy: ['#F7C548', '#F28CB1', '#8CC7F2', '#B7E08C', '#C9A7F0'].map((c) => phys(c, { roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.1 })),
    candyCenter: phys('#fffaf0', { roughness: 0.2, clearcoat: 0.6 }),
    marsh: ['#FFFDF8', '#F9D9E4', '#D9F0E4', '#FFF1C9'].map((c) => phys(c, { roughness: 0.92, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') })),
    paper: std('#F3EBDD', { roughness: 0.92 }),
    paperWhite: std('#FCFAF6', { roughness: 0.85 }),
    kraft: std('#C49A6C', { roughness: 0.95 }),
    tagPaper: std('#86D3DA', { roughness: 0.92 }), // thẻ treo giấy xanh ngọc như hũ thật
    rope: std('#B68B57', { roughness: 0.95 }),
    rope2: std('#9C7344', { roughness: 0.95 }),
    red: phys('#B3202A', { roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#ff8a8a') }),
    redGloss: phys('#C8202C', { roughness: 0.3, clearcoat: 0.6 }),
    black: std('#151212', { roughness: 0.6 }),
    white: std('#ffffff', { roughness: 0.6 }),
    green: std('#2F6B3A', { roughness: 0.7 }),
    leaf: std('#5E9E4F', { roughness: 0.55, side: THREE.DoubleSide }),
    stem: std('#4E7A3A', { roughness: 0.7 }),
    soil: std('#ffffff', { vertexColors: true, roughness: 1 }),
    wood: std('#C99B67', { roughness: 0.75 }),
    ghost: ['#E9F1F8', '#F8EAF0', '#FBF3DE'].map((c) => std(c, { roughness: 0.8 })),
    star: ['#F2C14E', '#F59BB4', '#9ED3F0', '#B7E08C', '#C9A7F0', '#F6A56B'].map((c) => phys(c, { roughness: 0.4, clearcoat: 0.3 })),
    heart: ['#D93B48', '#F27C93', '#B3202A'].map((c) => std(c, { roughness: 0.65 })),
    flower: ['#FFFFFF', '#EADFF2', '#F7E6EC'].map((c) => std(c, { roughness: 0.8 })),
    label: std('#FBF6EC', { roughness: 0.8 }),
    shadow: new THREE.ShadowMaterial({ opacity: 0.18 }),
  };
}
export type Materials = ReturnType<typeof createMaterials>;

// Ảnh dán (logo, mặt thiệp) chỉ có ở trình duyệt; khi dựng file .glb trên máy chủ thì dùng màu trơn
// logo: logo trong suốt; label: ảnh tem thật trước hũ; tag: chữ "thank you" trên thẻ treo; card: mặt thiệp
export type Textures = { logo?: THREE.Texture; label?: THREE.Texture; tag?: THREE.Texture; card?: THREE.Texture };
