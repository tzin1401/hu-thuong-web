'use client';
// Hũ 3D vẽ trực tiếp bằng three.js: mở/đóng nắp, món thả rơi từ miệng hũ, bấm thiệp để phóng to và viết lời nhắn.
// AR: xuất cảnh hiện tại ra .glb (có chữ trên thiệp) rồi mở bằng <model-viewer> ẩn; Android không có WebXR thì dùng file tĩnh.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import QRCode from 'qrcode';
import type { CardStyle } from '@/lib/catalog';
import { buildCard, buildJarShell, buildPellets } from '@/lib/jar3d/jar';
import { createMaterials, TOP_Y, type Materials, type Textures } from '@/lib/jar3d/kit';
import { PieceKit, decorPieces, plantPieces, slotPieces, xmasPieces, type Piece } from '@/lib/jar3d/pieces';
import type { JarSpec } from '@/lib/jar3d/scene';
import { createJarPhysics } from '@/lib/jar3d/physics';
import { drawCard, handFont } from '@/lib/jar3d/cardCanvas';
import { device, track } from '@/lib/client/track';
import { sessionFlag } from '@/lib/client/store';
import Modal from './Modal';

type MV = HTMLElement & { canActivateAR?: boolean; activateAR?: () => void; src?: string };
export type CardState = { thiep: CardStyle; loi: string };

// ----- Nhóm món theo khóa: đổi ô nào thì chỉ thay nhóm đó (và các ô phía trên) -----
type Group = { key: string; slot: number; fall: boolean; build: (k: PieceKit) => Piece[] };
function groupsFor(spec: JarSpec): Group[] {
  if (spec.kind === 'plant') return [{ key: 'plant', slot: 0, fall: true, build: plantPieces }];
  const g: Group[] = spec.kind === 'xmas'
    ? [{ key: 'xmas', slot: 0, fall: true, build: xmasPieces }]
    : spec.slots.map((c, i) => ({ key: `${i}:${c}`, slot: i, fall: true, build: (k: PieceKit) => slotPieces(k, c, i) }));
  for (const d of spec.decor ?? []) {
    const fall = d === 'sao-giay' || d === 'tim-giay' || d === 'hoa-kho';
    g.push({ key: `d:${d}`, slot: fall ? 3 : 4, fall, build: (k) => decorPieces(k, [d]) });
  }
  return g;
}

// ----- Hiệu ứng -----
type Anim = {
  obj: THREE.Object3D; kind: Piece['kind'] | 'out'; t: number; delay: number;
  to: THREE.Vector3; toQ: THREE.Quaternion; from: THREE.Vector3; fromQ: THREE.Quaternion; spin: THREE.Vector3; done?: () => void;
};
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

// Nắp: 0 = đậy, 1 = đặt cạnh hũ. 0–0.4 vặn ngược và nhấc lên; 0.4–1 bay vòng cung sang phải phía sau
const LID_REST = new THREE.Vector3(0.03, 0, -0.105); // phía sau, không chạm hũ và thiệp
function poseLid(lid: THREE.Object3D, p: number, base: number) {
  const a = clamp01(p / 0.4), b = easeInOut(clamp01((p - 0.4) / 0.6));
  const up = base + 0.012 * easeOut(a);
  lid.rotation.set(0, -2.4 * easeInOut(a) - 0.6 * b, 0);
  lid.position.set(LID_REST.x * b, up + (0 - up) * b + Math.sin(Math.PI * b) * 0.045, LID_REST.z * b);
  lid.rotation.z = -Math.sin(Math.PI * b) * 0.5;
}

export default function Jar3D({
  spec, card, cardPlaceholder = 'Bấm vào thiệp để viết lời nhắn', onCardClick, cardZoom = false,
  label, toolbar, arFallback, cauHinh, onArExit, compact = false,
}: {
  spec: JarSpec;
  card: CardState | null;
  cardPlaceholder?: string;
  onCardClick?: () => void;
  cardZoom?: boolean;
  label: string;
  toolbar?: React.ReactNode;
  arFallback: string; // file .glb tĩnh cho Scene Viewer
  cauHinh: string[] | null;
  onArExit?: () => void;
  compact?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{
    setSpec: (s: JarSpec) => void; setCard: (c: CardState | null, ph: string) => void;
    zoom: (on: boolean) => void; lid: (open: boolean) => void; exportGlb: () => Promise<Blob>;
  } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [lidOpen, setLidOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const clickRef = useRef(onCardClick);
  clickRef.current = onCardClick;

  // ----- Dựng cảnh một lần -----
  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch { setStatus('error'); return; }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    // Nền đặc (không trong suốt) để kính khúc xạ thấy được phía sau; dải màu giấy kem nhạt dần xuống
    const bgCanvas = Object.assign(document.createElement('canvas'), { width: 4, height: 256 });
    const bg = bgCanvas.getContext('2d')!, grad = bg.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fffaf1'); grad.addColorStop(0.6, '#f3e6d0'); grad.addColorStop(1, '#e8d5b6');
    bg.fillStyle = grad; bg.fillRect(0, 0, 4, 256);
    const bgTex = new THREE.CanvasTexture(bgCanvas);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.6;
    const sun = new THREE.DirectionalLight('#fff4e6', 1.5);
    sun.position.set(0.25, 0.45, 0.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -0.18, right: 0.18, top: 0.18, bottom: -0.18, near: 0.05, far: 1.2 });
    sun.shadow.radius = 6;
    sun.shadow.bias = -0.0004;
    scene.add(sun, new THREE.HemisphereLight('#fff8ef', '#c9b79a', 0.5));

    const m: Materials = createMaterials('live');
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2), m.shadow);
    ground.receiveShadow = true;
    scene.add(ground);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 5);
    const home = { pos: new THREE.Vector3(0.1, 0.19, 0.46), target: new THREE.Vector3(0.012, 0.05, 0.0) };
    if (compact) home.pos.multiplyScalar(1.08);
    camera.position.copy(home.pos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(home.target);
    Object.assign(controls, {
      enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 0.14, maxDistance: 0.7,
      minPolarAngle: 0.25, maxPolarAngle: Math.PI / 2 - 0.04, autoRotate: !reduced, autoRotateSpeed: 0.7,
    });
    let idleAt = performance.now();
    let viewed = false;
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
      if (!viewed) { viewed = true; track('view_3d', { trang: location.pathname, cau_hinh: cauHinh }); }
    });
    controls.addEventListener('end', () => { idleAt = performance.now(); });

    // Ảnh dán: logo và mặt thiệp
    const tex: Textures = {};
    const cardCanvas = document.createElement('canvas');
    tex.card = new THREE.CanvasTexture(cardCanvas);
    tex.card.colorSpace = THREE.SRGBColorSpace;
    tex.card.anisotropy = renderer.capabilities.getMaxAnisotropy();
    let cardState: CardState | null = null, placeholder = '';
    const paintCard = () => {
      if (!cardState) return;
      drawCard(cardCanvas, cardState.thiep, cardState.loi, placeholder);
      tex.card!.needsUpdate = true;
    };

    const kit = new PieceKit(m);
    const world = new THREE.Group();
    scene.add(world);
    let shell: ReturnType<typeof buildJarShell> | null = null;
    let cardObj: ReturnType<typeof buildCard> | null = null;
    const pellets = buildPellets(m);
    world.add(pellets);

    const live = new Map<string, { group: Group; objs: THREE.Object3D[] }>();
    let anims: Anim[] = [];
    let lid = { p: 0, target: 0, base: 0, auto: false, manual: false };
    let pendingSpec: JarSpec | null = null;
    const phys = createJarPhysics();
    const DROP_GAP = 0.22; // giây giữa 2 món: thả từng món một, theo thứ tự

    // Thả một nhóm món: rơi từ trên miệng hũ theo trọng lực, nảy nhẹ, bẹp khi chạm
    const drop = (pieces: Piece[], delay: number) => {
      pieces.forEach(({ obj, kind }, i) => {
        const to = obj.position.clone(), toQ = obj.quaternion.clone();
        const spin = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).multiplyScalar(2.2);
        const from = kind === 'fall'
          ? new THREE.Vector3(to.x * 0.35 + (Math.random() - 0.5) * 0.01, TOP_Y + 0.07 + Math.random() * 0.03, to.z * 0.35 + (Math.random() - 0.5) * 0.01)
          : to.clone();
        const fromQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
        world.add(obj);
        if (reduced || kind === 'static') return;
        obj.visible = kind !== 'fall';
        obj.position.copy(from);
        if (kind !== 'fall') obj.scale.setScalar(0.001);
        anims.push({ obj, kind, t: 0, delay: delay + i * (kind === 'fall' ? DROP_GAP : 0.05), to, toQ, from, fromQ, spin });
      });
    };
    // Nhấc món ra: bay lên khỏi miệng hũ rồi biến mất
    const lift = (objs: THREE.Object3D[], delay: number) => {
      objs.forEach((obj, i) => {
        phys.remove(obj);
        if (reduced) { world.remove(obj); return; }
        anims = anims.filter((a) => a.obj !== obj);
        anims.push({
          obj, kind: 'out', t: 0, delay: delay + i * 0.02, to: obj.position.clone(), toQ: obj.quaternion.clone(),
          from: obj.position.clone(), fromQ: obj.quaternion.clone(), spin: new THREE.Vector3(), done: () => world.remove(obj),
        });
      });
    };

    const applySpec = (spec: JarSpec) => {
      const want = groupsFor(spec);
      const wantKeys = new Set(want.map((g) => g.key));
      // ô thấp nhất bị đổi: các món rơi phía trên phải nhấc ra và thả lại theo thứ tự từ dưới lên
      let lowest = Infinity;
      for (const [k, v] of live) if (!wantKeys.has(k) && v.group.fall) lowest = Math.min(lowest, v.group.slot);
      for (const g of want) if (!live.has(g.key) && g.fall) lowest = Math.min(lowest, g.slot);
      let removed = 0;
      for (const [k, v] of [...live]) {
        if (!wantKeys.has(k) || (v.group.fall && v.group.slot > lowest)) {
          lift(v.objs, 0);
          if (v.group.fall) removed += v.objs.length;
          live.delete(k);
        }
      }
      const adding = want.filter((g) => !live.has(g.key));
      const needsLid = (removed > 0 || adding.some((g) => g.fall)) && spec.kind !== 'plant';
      if (needsLid && lid.p < 1 && !reduced) {
        if (lid.target === 0) { lid.target = 1; lid.auto = true; setLidOpen(true); }
      }
      let t = (removed ? 0.35 : 0) + (needsLid && lid.p < 0.95 && !reduced ? 1.0 * (1 - lid.p) : 0);
      for (const g of adding) {
        const pieces = g.build(kit);
        const objs = pieces.map((p) => p.obj);
        drop(pieces, t);
        live.set(g.key, { group: g, objs });
        t += g.fall ? objs.length * DROP_GAP + 0.15 : 0.1;
      }
      // hũ thành chậu cây không có nắp và thiệp
      if (shell) shell.lid.visible = spec.kind !== 'plant';
      if (cardObj) cardObj.root.visible = spec.kind !== 'plant';
      idleAt = performance.now() + t * 1000;
    };

    // Phóng to vào thiệp
    let zoom = { on: false, t: 1, fromPos: new THREE.Vector3(), fromTarget: new THREE.Vector3(), toPos: new THREE.Vector3(), toTarget: new THREE.Vector3() };
    let saved = { pos: home.pos.clone(), target: home.target.clone() };
    const setZoom = (on: boolean) => {
      if (!cardObj || zoom.on === on) return;
      if (on) {
        saved = { pos: camera.position.clone(), target: controls.target.clone() };
        cardObj.card.updateWorldMatrix(true, false);
        const center = new THREE.Vector3().setFromMatrixPosition(cardObj.card.matrixWorld);
        const normal = new THREE.Vector3(0, 0, 1).transformDirection(cardObj.card.matrixWorld);
        zoom = { ...zoom, toTarget: center, toPos: center.clone().addScaledVector(normal, 0.2 * (camera.aspect < 0.8 ? 1.5 : 1)) };
      } else zoom = { ...zoom, toTarget: saved.target, toPos: saved.pos };
      zoom.on = on;
      zoom.t = reduced ? 1 : 0;
      zoom.fromPos = camera.position.clone();
      zoom.fromTarget = controls.target.clone();
      controls.enabled = !on;
      controls.autoRotate = false;
    };

    // Bấm vào thiệp
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let down = { x: 0, y: 0 };
    const hitCard = (e: PointerEvent) => {
      if (!cardObj || !cardObj.root.visible) return false;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      return ray.intersectObject(cardObj.root, true).length > 0;
    };
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; // đang xoay, không phải bấm
      if (clickRef.current && hitCard(e)) clickRef.current();
    };
    const onMove = (e: PointerEvent) => {
      if (e.buttons) return;
      renderer.domElement.style.cursor = clickRef.current && hitCard(e) ? 'pointer' : '';
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove);

    // ----- Vòng vẽ -----
    const timer = new THREE.Timer();
    const tick = (time: number) => {
      timer.update(time);
      const dt = Math.min(timer.getDelta(), 1 / 20);
      const now = performance.now();
      // nắp
      if (shell) {
        if (lid.auto && lid.target === 1 && anims.length === 0 && phys.settled() && now - idleAt > 1200) {
          lid.target = 0; lid.auto = false; setLidOpen(false);
        }
        if (lid.p !== lid.target) {
          lid.p = reduced ? lid.target : lid.target > lid.p ? Math.min(lid.target, lid.p + dt / 1.1) : Math.max(lid.target, lid.p - dt / 1.1);
          poseLid(shell.lid, lid.p, lid.base);
        }
      }
      // món đang rơi / bay ra
      const lidReady = lid.p > 0.55 || !shell?.lid.visible;
      anims = anims.filter((a) => {
        if ((a.kind === 'fall' || a.kind === 'out') && !lidReady) return true;
        a.t += dt;
        const t = a.t - a.delay;
        if (t < 0) { if (a.kind === 'fall') a.obj.visible = false; return true; }
        a.obj.visible = true;
        if (a.kind === 'out') {
          const u = clamp01(t / 0.45);
          a.obj.position.set(a.from.x * (1 - u), a.from.y + (TOP_Y + 0.08 - a.from.y) * easeInOut(u), a.from.z * (1 - u));
          a.obj.scale.setScalar(1 - easeInOut(u) * 0.999);
          if (u >= 1) { a.done?.(); return false; }
          return true;
        }
        // đến lượt: giao món cho vật lý, từ đây nó tự rơi, va chạm và nằm yên
        if (a.kind === 'fall') { phys.add(a.obj); return false; }
        // nơ, sticker, cây mầm: bật lên với độ nảy
        const u = clamp01(t / (a.kind === 'grow' ? 1.1 : 0.55));
        const back = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; // easeOutBack
        a.obj.scale.setScalar(Math.max(0.001, back));
        return u < 1;
      });
      phys.step(dt);
      // camera tới thiệp
      if (zoom.t < 1) {
        zoom.t = Math.min(1, zoom.t + dt / 0.9);
        const k = easeInOut(zoom.t);
        camera.position.lerpVectors(zoom.fromPos, zoom.toPos, k);
        controls.target.lerpVectors(zoom.fromTarget, zoom.toTarget, k);
        camera.lookAt(controls.target);
        if (zoom.t >= 1 && !zoom.on) controls.enabled = true;
      } else if (!zoom.on) {
        if (!controls.autoRotate && !reduced && now - idleAt > 6000 && anims.length === 0 && phys.settled()) controls.autoRotate = true;
        controls.update(dt);
      }
      renderer.render(scene, camera);
    };

    // Chỉ vẽ khi khung 3D đang hiện trên màn hình
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      renderer.setAnimationLoop(visible && !document.hidden ? tick : null);
      timer.reset();
    });
    io.observe(el);
    const onVis = () => renderer.setAnimationLoop(visible && !document.hidden ? tick : null);
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    let disposed = false;
    api.current = {
      setSpec: (s) => { if (shell) applySpec(s); else pendingSpec = s; },
      setCard: (c, ph) => { cardState = c; placeholder = ph; paintCard(); },
      zoom: setZoom,
      lid: (open) => { lid.target = open ? 1 : 0; lid.auto = false; lid.manual = open; setLidOpen(open); },
      exportGlb: async () => {
        const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
        // Xuất đúng cảnh khách đang thấy (món nằm theo kết quả rơi), đậy nắp, kính đổi sang loại iPhone hiển thị được
        const s = new THREE.Scene();
        const copy = world.clone(true);
        const exportGlass = createMaterials('export').glass;
        copy.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material === m.glass) o.material = exportGlass;
          if (o.name === 'lid') { o.position.set(0, lid.base, 0); o.rotation.set(0, 0, 0); }
        });
        s.add(copy);
        const buf = (await new GLTFExporter().parseAsync(s, { binary: true, maxTextureSize: 1024 })) as ArrayBuffer;
        return new Blob([buf], { type: 'model/gltf-binary' });
      },
    };

    // Nạp logo + font viết tay rồi mới dựng hũ
    const fam = handFont();
    Promise.all([
      new THREE.TextureLoader().loadAsync('/brand/logo-640.webp').then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex.logo = t; }).catch(() => {}),
      document.fonts?.load(`60px ${fam}`).catch(() => {}),
    ]).then(() => {
      if (disposed) return;
      shell = buildJarShell(m, tex);
      lid.base = shell.lid.position.y;
      world.add(shell.root);
      cardObj = buildCard(m, tex);
      world.add(cardObj.root);
      paintCard();
      if (pendingSpec) { applySpec(pendingSpec); pendingSpec = null; }
      setStatus('ok');
      setHint(!!clickRef.current);
    });

    return () => {
      disposed = true;
      api.current = null;
      io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      for (const v of Object.values(m)) for (const mm of [v].flat()) (mm as THREE.Material).dispose?.();
      tex.card?.dispose(); tex.logo?.dispose(); envTex.dispose(); pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { api.current?.setSpec(spec); }, [spec]);
  useEffect(() => { api.current?.setCard(card, cardPlaceholder); }, [card, cardPlaceholder, status]);
  useEffect(() => { api.current?.zoom(cardZoom); }, [cardZoom, status]);

  return (
    <div className={`viewer jar3d ${compact ? 'compact' : ''}`} ref={host} role="img" aria-label={label}>
      {status !== 'ok' && (
        <div className="status" role="status">
          {status === 'loading' ? <span className="loading-jar">Đang mở hũ…</span> : 'Máy của bạn chưa vẽ được 3D. Bạn vẫn chọn món và đặt hàng bình thường.'}
        </div>
      )}
      {status === 'ok' && hint && !cardZoom && card && (
        <button type="button" className="card-hint" onClick={() => onCardClick?.()}>✎ Bấm vào thiệp để viết lời nhắn</button>
      )}
      <div className="toolbar">
        <div className="row" style={{ gap: 8 }}>
          {spec.kind !== 'plant' && status === 'ok' && !cardZoom && (
            <button type="button" className="btn btn-sm btn-ghost lid-btn" aria-pressed={lidOpen} onClick={() => api.current?.lid(!lidOpen)}>
              {lidOpen ? 'Đậy nắp' : 'Mở nắp'}
            </button>
          )}
          {toolbar}
        </div>
        {!cardZoom && <ArButton api={api} spec={spec} arFallback={arFallback} cauHinh={cauHinh} onArExit={onArExit} disabled={status !== 'ok'} />}
      </div>
    </div>
  );
}

// ----- Nút AR -----
function ArButton({ api, spec, arFallback, cauHinh, onArExit, disabled }: {
  api: React.RefObject<{ exportGlb: () => Promise<Blob> } | null>;
  spec: JarSpec; arFallback: string; cauHinh: string[] | null; onArExit?: () => void; disabled: boolean;
}) {
  const [dev, setDev] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [guide, setGuide] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [prep, setPrep] = useState<'idle' | 'busy' | 'ready' | 'none'>('idle');
  const mv = useRef<MV | null>(null);
  const url = useRef<string | null>(null);
  useEffect(() => { setDev(device()); }, []);
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current); mv.current?.remove(); }, []);

  const data = () => ({ cau_hinh: cauHinh, che_do: spec.kind === 'plant' ? 'chau-cay' : 'khi-tang' });
  const loadInto = (el: MV, src: string, modes: string) => new Promise<void>((ok, fail) => {
    el.setAttribute('ar-modes', modes);
    el.addEventListener('load', () => ok(), { once: true });
    el.addEventListener('error', () => fail(new Error('load')), { once: true });
    el.setAttribute('src', src);
  });

  // Chuẩn bị trước khi khách bấm "Mở camera" để lệnh mở AR nằm trong cú bấm
  async function prepare() {
    setPrep('busy');
    try {
      await import('@google/model-viewer');
      if (!mv.current) {
        const el = document.createElement('model-viewer') as MV;
        Object.assign(el.style, { position: 'fixed', width: '2px', height: '2px', left: '0', bottom: '0', opacity: '0', pointerEvents: 'none' });
        for (const [k, v] of Object.entries({ ar: '', 'ar-scale': 'fixed', 'ar-placement': 'floor', loading: 'eager', alt: 'Hũ Thương AR' })) el.setAttribute(k, v);
        let presenting = false;
        el.addEventListener('ar-status', (e) => {
          const s = (e as CustomEvent).detail?.status;
          if (s === 'session-started') { presenting = true; sessionFlag('ar', true); track('ar_launch', { ...data(), thiet_bi: device() }); }
          if (s === 'failed') track('ar_fail', data());
          if (s === 'not-presenting' && presenting) { presenting = false; onArExit?.(); }
        });
        document.body.append(el);
        mv.current = el;
      }
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(await api.current!.exportGlb());
      await loadInto(mv.current, url.current, 'webxr quick-look');
      // Android không có WebXR: Scene Viewer cần đường dẫn thật, dùng file tĩnh (không có chữ trên thiệp)
      if (!mv.current.canActivateAR && dev === 'android') await loadInto(mv.current, arFallback, 'scene-viewer');
      setPrep(mv.current.canActivateAR ? 'ready' : 'none');
    } catch {
      track('ar_fail', data());
      setPrep('none');
    }
  }

  const showQr = async () => {
    setQr(await QRCode.toDataURL(location.href, { width: 260, margin: 2, color: { dark: '#2B1A14', light: '#FFFDF8' } }));
    track('ar_qr_shown', { cau_hinh: cauHinh });
  };

  return (
    <>
      <button type="button" className="btn btn-sm btn-ar" disabled={disabled}
        onClick={() => { if (dev === 'desktop') showQr(); else { setGuide(true); prepare(); } }}>
        <span aria-hidden>✦</span> Xem trên bàn của bạn
      </button>
      {guide && (
        <Modal title="Xem hũ trên bàn của bạn" onClose={() => setGuide(false)}>
          <p>Hướng camera xuống mặt bàn, di chuyển điện thoại chậm để máy nhận mặt phẳng. Hũ ảo có đúng kích thước thật, kèm cả thiệp bạn vừa viết.</p>
          {prep === 'none'
            ? <p className="notice">Máy của bạn chưa hỗ trợ AR. Bạn vẫn xoay và phóng to hũ 3D ngay trên trang.</p>
            : <button className="btn btn-block" disabled={prep !== 'ready'} onClick={() => { setGuide(false); mv.current?.activateAR?.(); }}>
                {prep === 'ready' ? 'Mở camera' : 'Đang chuẩn bị hũ…'}
              </button>}
        </Modal>
      )}
      {qr && (
        <Modal title="Mở trên điện thoại" onClose={() => setQr(null)}>
          <p>Quét mã bằng điện thoại để đặt hũ này lên bàn của bạn.</p>
          <div className="qr-box"><img src={qr} alt="Mã QR mở trang này trên điện thoại" style={{ width: 240, height: 240 }} /></div>
        </Modal>
      )}
    </>
  );
}
