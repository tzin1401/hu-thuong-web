// Hũ 3D trưng ở đầu trang chủ: nền trong suốt (đặt trên miếng vá jean), hơi nghiêng, kéo để xoay tùy ý.
// Chỉ chạy ở trình duyệt; trang chủ nạp file này bằng import() sau khi trang đã hiện để không chậm lần tải đầu.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildStatic } from './scene.ts';
import type { Textures } from './kit.ts';

export async function mountShowcase(el: HTMLElement, onReady: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  el.append(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.6;
  const sun = new THREE.DirectionalLight('#fff4e6', 1.3);
  sun.position.set(0.3, 0.5, 0.4);
  scene.add(sun, new THREE.HemisphereLight('#fff8ef', '#2e4a78', 0.6));

  const tex: Textures = {};
  try {
    tex.logo = await new THREE.TextureLoader().loadAsync('/brand/logo-640.webp');
    tex.logo.colorSpace = THREE.SRGBColorSpace;
    tex.logo.anisotropy = 8;
  } catch { /* không có logo thì dán tem trơn */ }

  // Hũ mẫu: cookie đáy, bánh dâu, macaron, rắc sao giấy, thắt nơ, dán sticker mèo
  const jar = buildStatic(
    { kind: 'custom', slots: ['cookie', 'dau-bong-hoa', 'macaron'], decor: ['sao-giay', 'no-ruy-bang', 'sticker-meo'] },
    'export', tex, { extras: false },
  );
  // hơi nghiêng cho có dáng; xoay quanh tâm hũ
  const tilt = new THREE.Group();
  jar.position.y = -0.058;
  tilt.add(jar);
  tilt.rotation.set(0.12, 0, -0.16);
  scene.add(tilt);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 5);
  camera.position.set(0.1, 0.07, 0.3);
  const controls = new OrbitControls(camera, canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(controls, { enableDamping: true, enablePan: false, enableZoom: false, autoRotate: !reduced, autoRotateSpeed: 1.4, rotateSpeed: 0.8 });
  canvas.style.touchAction = 'pan-y'; // vuốt dọc vẫn cuộn trang trên điện thoại
  canvas.style.cursor = 'grab';
  controls.addEventListener('start', () => { canvas.style.cursor = 'grabbing'; controls.autoRotate = false; });
  controls.addEventListener('end', () => { canvas.style.cursor = 'grab'; if (!reduced) setTimeout(() => { controls.autoRotate = true; }, 2500); });

  const tick = () => { controls.update(); renderer.render(scene, camera); };
  let visible = false;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; renderer.setAnimationLoop(visible ? tick : null); });
  io.observe(el);
  const ro = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  });
  ro.observe(el);
  onReady();

  return () => {
    io.disconnect(); ro.disconnect();
    renderer.setAnimationLoop(null);
    controls.dispose();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
    tex.logo?.dispose(); env.dispose(); pmrem.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
