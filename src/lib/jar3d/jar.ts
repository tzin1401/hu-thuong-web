// Vỏ hũ thủy tinh, nắp, dây thừng, tag, tem logo, thiệp đứng phía trước và viên đất nén.
import * as THREE from 'three';
import {
  APOTHEM, BODY_H, CORNER, FLOOR, LID_H, LID_R, MOUTH_R, NECK_H, NECK_Y, R, SHOULDER_H, TOP_Y, WALL,
  hexRing, hsl, jitter, loft, mat4, mergeColored, mesh, paint, rng, roundedHexShape,
  type Materials, type Textures,
} from './kit.ts';

const N = 120; // số điểm trên một vòng

// Thân hũ: một mặt liền từ đáy ngoài → vai → cổ → vành miệng → vào trong → đáy trong
function glassGeometry() {
  const outer = hexRing(R, CORNER, N);
  const inner = hexRing(R - WALL, Math.max(0.001, CORNER - WALL), N);
  const circle = (pts: [number, number][], r: number) => pts.map(([x, z]) => { const a = Math.atan2(z, x); return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  const ring = (pts: [number, number][], y: number, k = 1): [number, number, number][] => pts.map(([x, z]) => [x * k, y, z * k]);
  const blend = (a: [number, number][], b: [number, number][], t: number, y: number): [number, number, number][] =>
    a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, y, p[1] + (b[i][1] - p[1]) * t]);
  const neckOut = circle(outer, MOUTH_R), neckIn = circle(inner, MOUTH_R - WALL);
  const rings: [number, number, number][][] = [];
  // đáy ngoài bo tròn
  rings.push(ring(outer, 0, 0.93), ring(outer, 0.0007, 0.975), ring(outer, 0.0025));
  rings.push(ring(outer, BODY_H));
  // vai: thân đứng → cong vào → gần nằm ngang ở cổ
  for (let k = 1; k <= 8; k++) {
    const s = k / 8;
    rings.push(blend(outer, neckOut, 1 - Math.cos((s * Math.PI) / 2), BODY_H + SHOULDER_H * Math.sin((s * Math.PI) / 2)));
  }
  rings.push(ring(neckOut, TOP_Y - 0.0008), ring(neckOut, TOP_Y, 0.995));
  rings.push(ring(neckIn, TOP_Y, 1.005), ring(neckIn, TOP_Y - 0.0008));
  for (let k = 8; k >= 1; k--) {
    const s = k / 8;
    rings.push(blend(inner, neckIn, 1 - Math.cos((s * Math.PI) / 2), BODY_H - WALL * 0.6 + SHOULDER_H * Math.sin((s * Math.PI) / 2)));
  }
  rings.push(ring(inner, BODY_H - WALL * 0.6), ring(inner, FLOOR + 0.0015), ring(inner, FLOOR, 0.97));
  const wall = loft(rings);
  // Hai mặt đáy phẳng (ngoài nhìn xuống, trong nhìn lên)
  const bottom = new THREE.ShapeGeometry(roundedHexShape(R * 0.93, CORNER), 6).rotateX(Math.PI / 2);
  const floor = new THREE.ShapeGeometry(roundedHexShape((R - WALL) * 0.97, CORNER - WALL), 6).rotateX(-Math.PI / 2).translate(0, FLOOR, 0);
  // Ren cổ hũ: đường xoắn quanh cổ
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2 * 1.6;
    pts.push(new THREE.Vector3(Math.cos(a) * (MOUTH_R + 0.0004), NECK_Y + 0.0015 + (i / 160) * (NECK_H - 0.003), Math.sin(a) * (MOUTH_R + 0.0004)));
  }
  const thread = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.00055, 6, false);
  return { wall, bottom, floor, thread };
}

// Nắp kim loại đen có khía quanh viền và nhãn kraft tròn in logo trên mặt nắp
function lidGroup(m: Materials, tex: Textures) {
  const g = new THREE.Group();
  g.name = 'lid';
  const profile = [
    [MOUTH_R - 0.001, 0], [LID_R - 0.0004, 0], [LID_R, 0.0006], [LID_R, LID_H - 0.0022],
    [LID_R - 0.0007, LID_H - 0.0004], [LID_R - 0.0024, LID_H], [LID_R - 0.004, LID_H + 0.0003], [0, LID_H + 0.0009],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = new THREE.LatheGeometry(profile, 144);
  // khía dọc quanh viền nắp
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r > LID_R - 0.0009 && y > 0.0012 && y < LID_H - 0.0025) {
      const a = Math.atan2(z, x);
      const k = 1 + (0.00035 * Math.max(0, Math.cos(a * 72))) / r;
      p.setXYZ(i, x * k, y, z * k);
    }
  }
  shell.computeVertexNormals();
  g.add(mesh(shell, m.lid));
  g.add(mesh(new THREE.CircleGeometry(MOUTH_R - 0.001, 64).rotateX(Math.PI / 2), m.lidInner));
  g.add(mesh(new THREE.CircleGeometry(0.0235, 64).rotateX(-Math.PI / 2), m.kraft, [0, LID_H + 0.001, 0]));
  if (tex.logo) {
    const logoMat = new THREE.MeshStandardMaterial({ map: tex.logo, roughness: 0.85, transparent: true, alphaTest: 0.05 });
    g.add(mesh(new THREE.PlaneGeometry(0.038, 0.0213).rotateX(-Math.PI / 2), logoMat, [0, LID_H + 0.0013, 0]));
  }
  g.position.y = TOP_Y - 0.0045; // nắp ôm xuống cổ hũ
  return g;
}

// Dây thừng 2 sợi xoắn quanh cổ, có nút và 2 đầu dây thả xuống tag
function ropeAndTag(m: Materials, tex: Textures) {
  const g = new THREE.Group();
  g.name = 'rope';
  const y = NECK_Y + NECK_H * 0.25;
  const parts: { geo: THREE.BufferGeometry; color: string; matrix: THREE.Matrix4 }[] = [];
  for (const [phase, color] of [[0, '#B68B57'], [Math.PI, '#9C7344']] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      const tw = a * 26 + phase;
      const rr = MOUTH_R + 0.0019 + Math.cos(tw) * 0.0007;
      pts.push(new THREE.Vector3(Math.cos(a) * rr, y + Math.sin(tw) * 0.0007, Math.sin(a) * rr));
    }
    parts.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 360, 0.0009, 6, true), color, matrix: new THREE.Matrix4() });
  }
  // 2 đầu dây thả xuống từ nút ở góc trước-phải
  const knotA = Math.PI * 0.32;
  const kx = Math.cos(knotA) * (MOUTH_R + 0.0024), kz = Math.sin(knotA) * (MOUTH_R + 0.0024);
  parts.push({ geo: new THREE.SphereGeometry(0.0024, 12, 8), color: '#A77D4C', matrix: mat4([kx, y, kz], [0, 0, 0], [1.2, 0.9, 1]) });
  for (const side of [-1, 1]) {
    const tail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(kx, y, kz),
      new THREE.Vector3(kx + 0.004 + side * 0.002, y - 0.006, kz + 0.006),
      new THREE.Vector3(kx + 0.006 + side * 0.004, y - 0.016 - (side > 0 ? 0.004 : 0), kz + 0.008),
    ]);
    parts.push({ geo: new THREE.TubeGeometry(tail, 24, 0.0008, 6, false), color: '#A77D4C', matrix: new THREE.Matrix4() });
  }
  g.add(mesh(mergeColored(parts), m.vertex));
  // Nơ dây đay: 2 quai tròn ở nút (như hũ thật thắt nơ trên nắp)
  for (const side of [-1, 1]) {
    const loop: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      // quai hình giọt nước nằm ngang, chĩa sang trái/phải của nút
      const r = 0.0085 * Math.sin(t / 2);
      loop.push(new THREE.Vector3(kx + side * Math.abs(r) * 1.4 * Math.cos(knotA), y + 0.0042 * Math.sin(t), kz - side * Math.abs(r) * 1.4 * Math.sin(knotA) + 0.0012));
    }
    parts.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 40, 0.0008, 6, true), color: '#A77D4C', matrix: new THREE.Matrix4() });
  }
  g.add(mesh(mergeColored(parts.splice(-2)), m.vertex));
  // Thẻ treo giấy xanh ngọc viền lượn hình hoa, chữ hồng viết tay "thank you", lỗ xỏ dây ở cánh trên
  const s = new THREE.Shape();
  const R0 = 0.0105, lobes = 7;
  for (let i = 0; i <= 140; i++) {
    const a = (i / 140) * Math.PI * 2;
    const r = R0 * (0.86 + 0.14 * Math.abs(Math.cos((a * lobes) / 2)));
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = new THREE.Path(); hole.absarc(0, R0 * 0.72, 0.0009, 0, Math.PI * 2, true); s.holes.push(hole);
  const tag = new THREE.Group();
  tag.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0004, bevelEnabled: false }), m.tagPaper));
  if (tex.tag) tag.add(mesh(new THREE.PlaneGeometry(R0 * 1.5, R0 * 1.5), new THREE.MeshStandardMaterial({ map: tex.tag, transparent: true, alphaTest: 0.1, roughness: 0.9 }), [0, -0.0008, 0.00045]));
  tag.position.set(kx + 0.009, y - 0.026, kz + 0.0095);
  tag.rotation.set(0.12, -0.55, 0.22);
  tag.name = 'tag';
  g.add(tag);
  return g;
}

// Tem trên mặt trước thân hũ: ảnh tem thật (vuông bo góc, nền jean) nếu có, không thì logo trên nền giấy
const LABEL = 0.035;
function frontLabel(m: Materials, tex: Textures) {
  const g = new THREE.Group();
  const z = APOTHEM + 0.00035;
  if (tex.label) {
    g.add(mesh(new THREE.PlaneGeometry(LABEL, LABEL), new THREE.MeshStandardMaterial({ map: tex.label, transparent: true, alphaTest: 0.5, roughness: 0.6 }), [0, BODY_H * 0.45, z]));
  } else if (tex.logo) {
    g.add(mesh(new THREE.PlaneGeometry(0.052, 0.0292), new THREE.MeshStandardMaterial({ map: tex.logo, transparent: true, alphaTest: 0.05, roughness: 0.75 }), [0, BODY_H * 0.42, z]));
  } else {
    g.add(mesh(new THREE.PlaneGeometry(0.048, 0.027), m.label, [0, BODY_H * 0.42, z]));
    g.add(mesh(new THREE.PlaneGeometry(0.03, 0.0042), m.red, [0, BODY_H * 0.42, z + 0.0002]));
  }
  g.name = 'label';
  return g;
}

export function buildJarShell(m: Materials, tex: Textures, { lid = true }: { lid?: boolean } = {}) {
  const root = new THREE.Group();
  root.name = 'jar';
  const gl = glassGeometry();
  const glassParts = new THREE.Group();
  glassParts.name = 'glass';
  for (const geo of [gl.wall, gl.bottom, gl.floor, gl.thread]) {
    const g = mesh(geo, m.glass);
    g.castShadow = false;
    glassParts.add(g);
  }
  root.add(glassParts);
  root.add(frontLabel(m, tex));
  const rope = ropeAndTag(m, tex);
  root.add(rope);
  const lidG = lidGroup(m, tex);
  lidG.visible = lid;
  root.add(lidG);
  return { root, lid: lidG, rope };
}

// ----- Thiệp đứng trên đế gỗ phía trước bên phải hũ -----
export const CARD_W = 0.074;
export const CARD_H = 0.104;
// Thiệp đi kèm, đứng bên phải ngoài hũ (không bỏ vào trong)
export const CARD_POS = new THREE.Vector3(0.112, 0, 0.026);
export const CARD_ROT_Y = -0.5;
export const CARD_TILT = -0.2;

export function buildCard(m: Materials, tex: Textures) {
  const g = new THREE.Group();
  g.name = 'card';
  const face = tex.card
    ? new THREE.MeshStandardMaterial({ map: tex.card, roughness: 0.9 })
    : m.paperWhite;
  const edge = m.paper;
  const geo = new THREE.BoxGeometry(CARD_W, CARD_H, 0.0009);
  // thứ tự vật liệu của BoxGeometry: +x, -x, +y, -y, +z (mặt trước), -z
  const card = new THREE.Mesh(geo, [edge, edge, edge, edge, face, edge]);
  card.castShadow = true;
  card.name = 'card-face';
  const holder = new THREE.Group();
  holder.position.y = 0.006;
  holder.rotation.x = CARD_TILT;
  card.position.y = CARD_H / 2 - 0.003;
  holder.add(card);
  g.add(holder);
  // đế gỗ có khe
  const base = new THREE.ExtrudeGeometry(
    (() => { const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.lineTo(0.016, 0.009); s.lineTo(-0.016, 0.009); s.closePath(); return s; })(),
    { depth: 0.014, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2 },
  ).translate(0, 0, -0.007);
  g.add(mesh(base, m.wood));
  g.position.copy(CARD_POS);
  g.rotation.y = CARD_ROT_Y;
  return { root: g, card };
}

// 5 viên đất nén xơ dừa bên trái hũ (tặng kèm)
export function buildPellets(m: Materials) {
  const rand = rng('pellets');
  const g = new THREE.Group();
  g.name = 'pellets';
  const pos: [number, number][] = [[-0.078, 0.045], [-0.096, 0.016], [-0.074, 0.075], [-0.11, 0.05], [-0.1, 0.085]];
  for (const [x, z] of pos) {
    const geo = new THREE.CylinderGeometry(0.0165, 0.017, 0.008, 28, 3);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const a = Math.atan2(vz, vx);
      const k = 1 + Math.sin(a * 9 + x * 300) * 0.03 + (vy > 0.0035 ? -0.04 : 0);
      p.setXYZ(i, vx * k, vy + (vy > 0 ? Math.sin(a * 5) * 0.0006 : 0), vz * k);
    }
    geo.computeVertexNormals();
    paint(geo, (vx, vy, vz, c) => hsl(c, 0.07, 0.45, 0.2 + 0.08 * Math.abs(Math.sin(vx * 900 + vz * 700)) + (vy > 0.003 ? 0.04 : 0)));
    g.add(mesh(geo, m.soil, [x, 0.004, z], [jitter(rand, 0.06), rand() * 6, jitter(rand, 0.06)]));
  }
  return g;
}
