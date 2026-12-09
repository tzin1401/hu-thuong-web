// Từng món bỏ vào hũ (bánh, kẹo, đồ riêng, phụ kiện) và cách xếp chúng trong mỗi ô.
// Mỗi món là một Object3D đặt sẵn ở vị trí cuối; trình xem trực tiếp lấy vị trí này làm đích cho hiệu ứng thả rơi.
import * as THREE from 'three';
import type { DecorCode, MenuCode } from '../catalog.ts';
import {
  APOTHEM, FILL_TOP, FLOOR, LAYER_H, MOUTH_R, NECK_H, NECK_Y, R, WALL,
  hsl, jitter, mat4, mergeColored, mesh, paint, rng, roundedHexShape,
  type Materials, type Rand,
} from './kit.ts';

export type PieceKind = 'fall' | 'bow' | 'sticker' | 'grow' | 'static';
export type Piece = { obj: THREE.Object3D; slot: number; kind: PieceKind };

const V2 = (pts: number[][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

// Bộ đệm hình khối dùng lại giữa các lần dựng (mỗi kiểu có vài biến thể)
export class PieceKit {
  m: Materials;
  private cache = new Map<string, THREE.BufferGeometry>();
  constructor(m: Materials) { this.m = m; }
  geo(key: string, make: () => THREE.BufferGeometry) {
    let g = this.cache.get(key);
    if (!g) { g = make(); this.cache.set(key, g); }
    return g;
  }
}

// ---------- Bánh cookie socola chip (Ø ~3,3 cm) ----------
const COOKIE_R = 0.0165, COOKIE_H = 0.0072;
function cookieGeo(v: number) {
  const rand = rng('cookie' + v);
  const r = COOKIE_R, h = COOKIE_H;
  const g = new THREE.LatheGeometry(V2([[0, 0], [r * 0.9, 0], [r * 0.99, 0.0008], [r, 0.0026], [r * 0.97, h * 0.75], [r * 0.88, h * 0.95], [r * 0.62, h + 0.0008], [r * 0.3, h + 0.0013], [0, h + 0.0014]]), 56);
  const ph = [rand() * 6, rand() * 6, rand() * 6];
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const wob = 1 + 0.05 * Math.sin(3 * a + ph[0]) + 0.03 * Math.sin(7 * a + ph[1]) + 0.012 * Math.sin(17 * a + ph[2]);
    const bump = y > 0.002 ? 0.0008 * Math.sin(x * 900 + ph[0]) * Math.cos(z * 760 + ph[1]) : 0;
    p.setXYZ(i, x * wob, y + bump - h / 2, z * wob);
  }
  g.computeVertexNormals();
  paint(g, (x, y, z, c) => {
    const t = Math.hypot(x, z) / r;
    const n = 0.03 * Math.sin(x * 1500) * Math.cos(z * 1300);
    hsl(c, 0.08, 0.62, 0.55 - 0.15 * t * t + (y > h * 0.25 ? 0.03 : -0.05) + n);
  });
  const parts: { geo: THREE.BufferGeometry; color?: string; matrix?: THREE.Matrix4 }[] = [{ geo: g }];
  const chip = new THREE.IcosahedronGeometry(0.0021, 0);
  for (let k = 0; k < 8; k++) {
    const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * r * 0.72;
    const top = h / 2 + 0.0012 * (1 - (rr / r) ** 2) - 0.0004;
    const s = 0.7 + rand() * 0.6;
    parts.push({ geo: chip, color: rand() > 0.3 ? '#3b2012' : '#2a160b', matrix: mat4([Math.cos(a) * rr, top, Math.sin(a) * rr], [rand() * 3, rand() * 3, rand() * 3], [s, s * 0.7, s]) });
  }
  return mergeColored(parts);
}

// ---------- Macaron (Ø 3,3 cm, cao 1,9 cm) ----------
const MAC_R = 0.0165;
function macaron(k: PieceKit, color: number) {
  const g = new THREE.Group();
  const shell = k.geo('mac-shell', () => {
    const r = MAC_R;
    return new THREE.LatheGeometry(V2([[0, 0], [r * 0.97, 0], [r, 0.0009], [r * 0.985, 0.0026], [r * 0.88, 0.0047], [r * 0.62, 0.0061], [r * 0.3, 0.0067], [0, 0.0068]]), 48).translate(0, 0, 0);
  });
  const feet = k.geo('mac-feet', () => {
    const t = new THREE.TorusGeometry(MAC_R * 0.95, 0.0012, 8, 72).rotateX(Math.PI / 2);
    const p = t.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const n = 1 + 0.025 * Math.sin(a * 37) * Math.cos(a * 11);
      p.setXYZ(i, x * n, y * (1 + 0.3 * Math.sin(a * 23)), z * n);
    }
    t.computeVertexNormals();
    return t;
  });
  const fill = k.geo('mac-fill', () => new THREE.LatheGeometry(V2([[0, 0], [MAC_R * 0.86, 0], [MAC_R * 0.91, 0.0018], [MAC_R * 0.86, 0.0036], [0, 0.0036]]), 40));
  const shellMat = k.m.macaron[color % k.m.macaron.length];
  const feetMat = k.m.macaronFeet[color % k.m.macaronFeet.length];
  g.add(mesh(shell, shellMat, [0, 0.0068, 0], [Math.PI, 0, 0]));
  g.add(mesh(feet, feetMat, [0, 0.0075, 0]));
  g.add(mesh(fill, k.m.cream, [0, 0.0076, 0]));
  g.add(mesh(feet, feetMat, [0, 0.0113, 0]));
  g.add(mesh(shell, shellMat, [0, 0.0118, 0]));
  g.children.forEach((c) => { c.position.y -= 0.0093; });
  return g;
}

// ---------- Bánh quy dâu phủ kem hồng, rắc cốm ----------
function strawberryBiscuit(k: PieceKit, v: number) {
  const g = new THREE.Group();
  const base = k.geo('bis-base', () => {
    const r = 0.0105;
    const b = new THREE.LatheGeometry(V2([[0, 0], [r * 0.95, 0], [r, 0.001], [r, 0.003], [r * 0.94, 0.004], [0, 0.0042]]), 48);
    const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
      const s = 1 + 0.06 * Math.max(0, Math.cos(a * 12));
      p.setXYZ(i, x * s, p.getY(i), z * s);
    }
    b.computeVertexNormals();
    return paint(b, (x, y, z, c) => hsl(c, 0.09, 0.6, 0.62 - (y < 0.002 ? 0.08 : 0) + 0.02 * Math.sin(x * 2000)));
  });
  const top = k.geo('bis-top' + (v % 3), () => {
    const rand = rng('icing' + v);
    const ic = new THREE.LatheGeometry(V2([[0, 0], [0.0083, 0], [0.0086, 0.0008], [0.0076, 0.0024], [0.0042, 0.0033], [0, 0.0035]]), 48);
    const p = ic.attributes.position, ph = rand() * 6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
      const s = 1 + 0.09 * Math.max(0, Math.sin(a * 5 + ph));
      p.setXYZ(i, x * s, p.getY(i), z * s);
    }
    ic.computeVertexNormals();
    paint(ic, (_x, y, _z, c) => c.set(y > 0.002 ? '#F49AB0' : '#EE8AA3'));
    const parts: { geo: THREE.BufferGeometry; color?: string; matrix?: THREE.Matrix4 }[] = [{ geo: ic, matrix: mat4([0, 0.0042, 0]) }];
    const sprinkle = new THREE.CapsuleGeometry(0.00045, 0.0018, 2, 6);
    const cols = ['#ffffff', '#F7C548', '#8CC7F2', '#B7E08C', '#C9A7F0'];
    for (let s = 0; s < 9; s++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.0062;
      parts.push({ geo: sprinkle, color: cols[s % cols.length], matrix: mat4([Math.cos(a) * rr, 0.0042 + 0.0034 - (rr / 0.0083) ** 2 * 0.0012, Math.sin(a) * rr], [Math.PI / 2, rand() * 6, rand() * 6]) });
    }
    return mergeColored(parts);
  });
  g.add(mesh(base, k.m.vertex));
  g.add(mesh(top, k.m.vertexGloss));
  g.children.forEach((c) => { c.position.y -= 0.0038; });
  return g;
}

// ---------- Kẹo bông hoa 5 cánh ----------
function flowerCandy(k: PieceKit, color: number) {
  const g = new THREE.Group();
  const petals = k.geo('flower', () => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      const r = 0.0056 + 0.0024 * Math.cos(5 * t);
      if (i === 0) s.moveTo(r * Math.cos(t), r * Math.sin(t)); else s.lineTo(r * Math.cos(t), r * Math.sin(t));
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0011, bevelSize: 0.0009, bevelSegments: 4, curveSegments: 6 })
      .rotateX(-Math.PI / 2).translate(0, -0.0008, 0);
  });
  const center = k.geo('flower-c', () => new THREE.SphereGeometry(0.0021, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1));
  g.add(mesh(petals, k.m.candy[color % k.m.candy.length]));
  g.add(mesh(center, k.m.candyCenter, [0, 0.0018, 0]));
  return g;
}

// ---------- Marshmallow trụ bo tròn ----------
function marshmallow(k: PieceKit, color: number) {
  const geo = k.geo('marsh', () => {
    const r = 0.0074, h = 0.0118;
    return new THREE.LatheGeometry(V2([[0, 0], [r - 0.0022, 0], [r - 0.0007, 0.0005], [r, 0.0022], [r * 0.985, h / 2], [r, h - 0.0022], [r - 0.0007, h - 0.0005], [r - 0.0022, h], [0, h]]), 32)
      .translate(0, -h / 2, 0);
  });
  return mesh(geo, k.m.marsh[color % k.m.marsh.length]);
}

// ---------- Hình trái tim (sáp niêm phong, tim giấy) ----------
function heartShape(size: number) {
  const s = new THREE.Shape();
  const k = size / 16;
  s.moveTo(0, -6 * k);
  s.bezierCurveTo(-2 * k, -4 * k, -8 * k, -1 * k, -8 * k, 3 * k);
  s.bezierCurveTo(-8 * k, 7 * k, -3 * k, 8.5 * k, 0, 5 * k);
  s.bezierCurveTo(3 * k, 8.5 * k, 8 * k, 7 * k, 8 * k, 3 * k);
  s.bezierCurveTo(8 * k, -1 * k, 2 * k, -4 * k, 0, -6 * k);
  return s;
}
// ---------- Phụ kiện ----------
function starGeo() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.0026 : 0.0054;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0011, bevelSegments: 4 }).rotateX(-Math.PI / 2);
}
function driedFlowers(rand: Rand) {
  const parts: { geo: THREE.BufferGeometry; color?: string; matrix?: THREE.Matrix4 }[] = [];
  const bud = new THREE.IcosahedronGeometry(0.0012, 1);
  for (let s = 0; s < 7; s++) {
    const a = jitter(rand, 0.5), len = 0.026 + rand() * 0.012;
    const tip = new THREE.Vector3(Math.sin(a) * len * 0.5, len, jitter(rand, 0.006));
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(tip.x * 0.3, len * 0.55, tip.z * 0.5), tip);
    parts.push({ geo: new THREE.TubeGeometry(curve, 10, 0.00042, 5, false), color: '#7C8F5A' });
    for (let b = 0; b < 7; b++) {
      const sc = 0.7 + rand() * 0.7;
      parts.push({ geo: bud, color: rand() > 0.35 ? '#FFFFFF' : '#E6D8F2', matrix: mat4([tip.x + jitter(rand, 0.004), tip.y + jitter(rand, 0.003), tip.z + jitter(rand, 0.004)], [0, 0, 0], [sc, sc, sc]) });
    }
  }
  // dây buộc bó hoa
  parts.push({ geo: new THREE.TorusGeometry(0.0018, 0.0006, 6, 16).rotateX(Math.PI / 2), color: '#B3202A', matrix: mat4([0, 0.008, 0]) });
  return mergeColored(parts);
}
function bow(k: PieceKit) {
  const g = new THREE.Group();
  const loop = k.geo('bow-loop', () => new THREE.TorusGeometry(0.0062, 0.0021, 10, 36).scale(1, 0.62, 0.42));
  const knot = k.geo('bow-knot', () => new THREE.SphereGeometry(0.0032, 16, 12).scale(1, 1.1, 0.8));
  const tail = k.geo('bow-tail', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.0024, 0); s.lineTo(0.0024, 0); s.lineTo(0.0034, -0.019); s.lineTo(0.0005, -0.0165); s.lineTo(-0.0016, -0.0195); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: true, bevelSize: 0.0003, bevelThickness: 0.0003, bevelSegments: 2 });
  });
  g.add(mesh(loop, k.m.red, [-0.0068, 0.001, 0], [0, 0, 0.35]));
  g.add(mesh(loop, k.m.red, [0.0068, 0.001, 0], [0, 0, -0.35]));
  g.add(mesh(knot, k.m.red));
  g.add(mesh(tail, k.m.red, [-0.001, -0.001, -0.0004], [0, 0, -0.3]));
  g.add(mesh(tail, k.m.red, [0.001, -0.001, -0.0004], [0, Math.PI, 0.3]));
  return g;
}
function catSticker(k: PieceKit) {
  const g = new THREE.Group();
  const head = (s: number) => {
    const sh = new THREE.Shape();
    const pts: [number, number][] = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      pts.push([Math.cos(t) * 0.0105 * s, Math.sin(t) * 0.0088 * s - 0.001]);
    }
    sh.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) {
      const t = (i / 64) * Math.PI * 2;
      // hai tai nhọn ở 55° và 125°
      if (Math.abs(t - 0.96) < 0.05) sh.lineTo(0.0098 * s, 0.0145 * s);
      else if (Math.abs(t - 2.18) < 0.05) sh.lineTo(-0.0098 * s, 0.0145 * s);
      else sh.lineTo(...pts[i]);
    }
    return new THREE.ShapeGeometry(sh, 4);
  };
  g.add(mesh(k.geo('cat-border', () => head(1.2)), k.m.paperWhite, [0, 0, 0]));
  g.add(mesh(k.geo('cat-head', () => head(1)), k.m.black, [0, 0, 0.0002]));
  const eye = k.geo('cat-eye', () => new THREE.CircleGeometry(0.0027, 20).scale(0.8, 1.1, 1));
  const pupil = k.geo('cat-pupil', () => new THREE.CircleGeometry(0.0013, 16));
  for (const x of [-0.0042, 0.0042]) {
    g.add(mesh(eye, k.m.white, [x, 0.0002, 0.0004]));
    g.add(mesh(pupil, k.m.black, [x + 0.0006, -0.0002, 0.0006]));
  }
  g.add(mesh(k.geo('cat-nose', () => new THREE.CircleGeometry(0.0009, 3).rotateZ(-Math.PI / 2)), k.m.redGloss, [0, -0.0032, 0.0005]));
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// ---------- Giáng sinh ----------
function candyCaneGeo() {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0, i * 0.0042, 0));
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push(new THREE.Vector3(-0.0065 + Math.cos(a) * 0.0065, 0.042 + Math.sin(a) * 0.0065, 0)); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0024, 10, false);
  const uv = geo.attributes.uv;
  const cols = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) {
    const c = new THREE.Color(Math.floor(uv.getX(i) * 22 + uv.getY(i) * 2) % 2 ? '#C0141E' : '#FFFFFF');
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}
function flatCookie(kind: 'tree' | 'santa') {
  const parts: { geo: THREE.BufferGeometry; color?: string; matrix?: THREE.Matrix4 }[] = [];
  const ex = (s: THREE.Shape, d = 0.004) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0012, bevelSegments: 3 });
  if (kind === 'tree') {
    const s = new THREE.Shape();
    s.moveTo(0, 0.014); s.lineTo(0.007, 0.006); s.lineTo(0.004, 0.006); s.lineTo(0.0095, -0.003); s.lineTo(0.0055, -0.003); s.lineTo(0.0115, -0.011); s.lineTo(-0.0115, -0.011); s.lineTo(-0.0055, -0.003); s.lineTo(-0.0095, -0.003); s.lineTo(-0.004, 0.006); s.lineTo(-0.007, 0.006); s.closePath();
    parts.push({ geo: ex(s), color: '#3F8A4C' });
    for (const [x, y, c] of [[0.003, 0.002, '#F2C14E'], [-0.004, -0.006, '#C0141E'], [0.005, -0.007, '#ffffff']] as const)
      parts.push({ geo: new THREE.SphereGeometry(0.0012, 8, 6), color: c, matrix: mat4([x, y, 0.0052]) });
  } else {
    const face = new THREE.Shape(); face.absarc(0, -0.003, 0.0085, 0, Math.PI * 2, false);
    parts.push({ geo: ex(face), color: '#F6D2BD' });
    const hat = new THREE.Shape(); hat.moveTo(-0.0085, 0.0015); hat.lineTo(0.0085, 0.0015); hat.lineTo(0.003, 0.014); hat.closePath();
    parts.push({ geo: ex(hat, 0.0045), color: '#C0141E' });
    const beard = new THREE.Shape(); beard.absarc(0, -0.006, 0.0068, Math.PI, Math.PI * 2, false);
    parts.push({ geo: ex(beard, 0.0046), color: '#ffffff' });
    parts.push({ geo: new THREE.SphereGeometry(0.0018, 10, 8), color: '#ffffff', matrix: mat4([0.003, 0.0145, 0.003]) });
  }
  return mergeColored(parts).rotateX(-Math.PI / 2);
}

// ---------- Xếp món theo ô ----------
const place = (obj: THREE.Object3D, pos: [number, number, number], rot: [number, number, number]) => {
  obj.position.set(...pos);
  obj.rotation.order = 'YXZ'; // xoay quanh trục đứng trước rồi mới nghiêng: món tựa thành nằm đúng hướng
  obj.rotation.set(...rot);
  return obj;
};

export function slotPieces(k: PieceKit, code: MenuCode, slot: number): Piece[] {
  const rand = rng(`${code}-${slot}`);
  const y0 = FLOOR + slot * LAYER_H;
  const out: Piece[] = [];
  const add = (obj: THREE.Object3D) => { obj.name = code; out.push({ obj, slot, kind: 'fall' }); };
  const spin = () => rand() * Math.PI * 2;
  if (code === 'cookie') {
    const spots: [number, number, number, number][] = [[-0.0125, 0.0058, -0.008, 0.22], [0.0128, 0.0065, 0.0075, -0.28], [-0.0045, 0.0158, 0.0115, 0.42], [0.0085, 0.0192, -0.0105, -0.46]];
    spots.forEach(([x, y, z, t], i) => {
      const v = (slot * 4 + i) % 4;
      add(place(mesh(k.geo('cookie' + v, () => cookieGeo(v)), k.m.vertex), [x, y0 + y, z], [t + jitter(rand, 0.1), spin(), jitter(rand, 0.25)]));
    });
  } else if (code === 'macaron') {
    const c0 = Math.floor(rand() * 5);
    add(place(macaron(k, c0), [-0.011, y0 + 0.0098, 0.0055], [0.16, spin(), -0.08]));
    add(place(macaron(k, c0 + 1 + Math.floor(rand() * 3)), [0.0115, y0 + 0.0125, -0.0055], [0.08, spin(), 0.62]));
  } else if (code === 'dau-bong-hoa') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + jitter(rand, 0.25);
      add(place(strawberryBiscuit(k, slot * 5 + i), [Math.cos(a) * 0.0185, y0 + 0.0045 + (i % 2) * 0.0012, Math.sin(a) * 0.0185], [jitter(rand, 0.2), spin(), jitter(rand, 0.2)]));
    }
    add(place(strawberryBiscuit(k, slot * 5 + 7), [0, y0 + 0.0062, 0], [jitter(rand, 0.15), spin(), jitter(rand, 0.15)]));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5 + jitter(rand, 0.2);
      const rr = i % 3 === 0 ? 0.005 : 0.0165;
      add(place(flowerCandy(k, i + slot), [Math.cos(a) * rr, y0 + 0.0135 + rand() * 0.004, Math.sin(a) * rr], [jitter(rand, 0.55), spin(), jitter(rand, 0.55)]));
    }
  } else if (code === 'marshmallow') {
    const bottom: [number, number][] = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * 0.0165, Math.sin((i * Math.PI) / 3) * 0.0165] as [number, number])];
    bottom.forEach(([x, z], i) => add(place(marshmallow(k, i + slot), [x + jitter(rand, 0.001), y0 + 0.0062, z + jitter(rand, 0.001)], [jitter(rand, 0.12), spin(), jitter(rand, 0.12)])));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const lying = rand() > 0.5;
      add(place(marshmallow(k, i + 2 + slot), [Math.cos(a) * 0.0115, y0 + (lying ? 0.0158 : 0.0182), Math.sin(a) * 0.0115], [lying ? Math.PI / 2 : jitter(rand, 0.35), spin(), jitter(rand, 0.35)]));
    }
  }
  // ô đồ riêng: để trống thật, khách tự bỏ thư tay, ảnh, vé của mình vào (không thả giấy minh họa)
  return out;
}

// Hũ Giáng Sinh (bộ có sẵn): 2 ô marshmallow, trên cùng kẹo gậy và bánh hình cây thông, ông già Noel
export function xmasPieces(k: PieceKit): Piece[] {
  const out = [...slotPieces(k, 'marshmallow', 0), ...slotPieces(k, 'marshmallow', 1)];
  const y = FLOOR + 2 * LAYER_H;
  const cane = k.geo('cane', candyCaneGeo);
  out.push({ obj: place(mesh(cane, k.m.vertexGloss), [-0.011, y - 0.005, 0.006], [0.12, 0.6, 0.1]), slot: 2, kind: 'fall' });
  out.push({ obj: place(mesh(cane, k.m.vertexGloss), [0.012, y - 0.006, -0.008], [-0.1, 2.4, -0.12]), slot: 2, kind: 'fall' });
  out.push({ obj: place(mesh(k.geo('xtree', () => flatCookie('tree')), k.m.vertex), [0.008, y + 0.008, 0.011], [-0.5, 0.2, 0.1]), slot: 2, kind: 'fall' });
  out.push({ obj: place(mesh(k.geo('xsanta', () => flatCookie('santa')), k.m.vertex), [-0.006, y + 0.009, -0.012], [0.55, 0.4, 0]), slot: 2, kind: 'fall' });
  return out;
}

// Phụ kiện: rắc trên cùng (sao, tim, hoa khô), thắt ở cổ (nơ), dán lên thân (sticker)
export function decorPieces(k: PieceKit, decor: DecorCode[]): Piece[] {
  const out: Piece[] = [];
  const top = FILL_TOP - 0.003;
  for (const d of decor) {
    const rand = rng('decor-' + d);
    if (d === 'sao-giay')
      for (let i = 0; i < 9; i++) {
        const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.024;
        out.push({ obj: place(mesh(k.geo('star', starGeo), k.m.star[i % k.m.star.length]), [Math.cos(a) * rr, top + rand() * 0.004, Math.sin(a) * rr], [jitter(rand, 0.6), rand() * 6, jitter(rand, 0.6)]), slot: 3, kind: 'fall' });
      }
    if (d === 'tim-giay')
      for (let i = 0; i < 6; i++) {
        const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.024;
        const geo = k.geo('heart', () => new THREE.ExtrudeGeometry(heartShape(0.0105), { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0007, bevelSegments: 3 }).rotateX(-Math.PI / 2));
        out.push({ obj: place(mesh(geo, k.m.heart[i % k.m.heart.length]), [Math.cos(a) * rr, top + 0.001 + rand() * 0.004, Math.sin(a) * rr], [jitter(rand, 0.5), rand() * 6, jitter(rand, 0.5)]), slot: 3, kind: 'fall' });
      }
    if (d === 'hoa-kho')
      out.push({ obj: place(mesh(k.geo('dried', () => driedFlowers(rng('dried'))), k.m.vertex), [-0.012, top - 0.002, -0.006], [0.15, 0.8, 1.15]), slot: 3, kind: 'fall' });
    if (d === 'no-ruy-bang') {
      const a = Math.PI * 0.62; // trước-trái, không đè nút dây thừng
      const obj = place(bow(k), [Math.cos(a) * (MOUTH_R + 0.0038), NECK_Y + NECK_H * 0.3, Math.sin(a) * (MOUTH_R + 0.0038)], [0.1, Math.PI / 2 - a, 0]);
      out.push({ obj, slot: 4, kind: 'bow' });
    }
    if (d === 'sticker-meo') {
      const phi = (Math.PI * 5) / 6; // mặt trước-trái
      const n = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi));
      const obj = catSticker(k);
      obj.position.copy(n.clone().multiplyScalar(APOTHEM + 0.0004)).setY(0.026);
      obj.rotation.set(0, Math.atan2(n.x, n.z), -0.12);
      out.push({ obj, slot: 4, kind: 'sticker' });
    }
  }
  return out;
}

// Chế độ "thành chậu cây": đất trong hũ và vài cây mầm
export function plantPieces(k: PieceKit): Piece[] {
  const out: Piece[] = [];
  const soilH = (FILL_TOP - FLOOR) * 0.62;
  const soil = k.geo('soil', () => {
    const g = new THREE.ExtrudeGeometry(roundedHexShape(R - WALL - 0.0006, 0.004), { depth: soilH, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > soilH - 0.0001) p.setY(i, soilH + 0.0012 * Math.sin(p.getX(i) * 400) * Math.cos(p.getZ(i) * 350));
    g.computeVertexNormals();
    return paint(g, (x, y, z, c) => hsl(c, 0.07, 0.4, 0.17 + 0.06 * Math.abs(Math.sin(x * 1200 + z * 900 + y * 500))));
  });
  out.push({ obj: place(mesh(soil, k.m.soil), [0, FLOOR, 0], [0, 0, 0]), slot: 0, kind: 'static' });
  const topY = FLOOR + soilH;
  const leafGeo = k.geo('leaf', () => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.006, 0.004, 0.012, 0); s.quadraticCurveTo(0.006, -0.004, 0, 0);
    return new THREE.ShapeGeometry(s, 8);
  });
  [[0, 0, 0.045, 0], [0.013, 0.009, 0.032, 1.6], [-0.012, -0.007, 0.028, 3.1], [0.006, -0.015, 0.022, 4.4]].forEach(([x, z, h, ry], i) => {
    const g = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.002, h * 0.5, 0), new THREE.Vector3(-0.001, h, 0.001));
    g.add(mesh(new THREE.TubeGeometry(curve, 12, 0.0011, 6, false), k.m.stem));
    for (const side of [-1, 1]) {
      const l = mesh(leafGeo, k.m.leaf, [0, h, 0], [0.25, side > 0 ? 0 : Math.PI, side * 0.35]);
      l.scale.setScalar(0.9 + (i === 0 ? 0.4 : 0));
      g.add(l);
    }
    place(g, [x, topY, z], [0, ry, 0]);
    out.push({ obj: g, slot: 1, kind: 'grow' });
  });
  return out;
}
