// Vật lý rơi thật cho trình xem trực tiếp: từng món là một vật cứng, rơi qua miệng hũ, va chạm, lăn rồi nằm yên.
// Khối va chạm lấy tự động từ hộp bao của món:
// - bánh/kẹo tròn dẹt → vòng nhiều quả cầu nhỏ (cầu va chạm êm, không rung như trụ lồi của cannon)
// - món tròn mập (marshmallow) và món khác → hộp
import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { FLOOR, R, TOP_Y, WALL } from './kit.ts';

const SLOW_MO = 0.75; // chậm hơn thực tế một chút để mắt kịp thấy món rơi
const MAX_V = 1.2; // m/s: chặn cú bật mạnh khi 2 món lỡ chồng vào nhau
const MAX_W = 20; // rad/s

export function createJarPhysics() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0), allowSleep: true });
  (world.solver as CANNON.GSSolver).iterations = 20;
  world.defaultContactMaterial.friction = 0.35; // trơn vừa đủ để món trượt vào khe, đống xếp chặt như đổ thật
  world.defaultContactMaterial.restitution = 0.1;
  // va chạm mềm hơn một chút: lún sâu thì đẩy ra từ từ, không bắn văng
  world.defaultContactMaterial.contactEquationStiffness = 2e6;
  world.defaultContactMaterial.contactEquationRelaxation = 4;

  // Lòng hũ: 6 vách dày theo mặt lục giác (góc ở 0°, 60°…; pháp tuyến mặt ở 30° + k·60°) và đáy dày
  const jar = new CANNON.Body({ type: CANNON.Body.STATIC });
  const ri = R - WALL, ap = ri * Math.cos(Math.PI / 6), T = 0.02, H = (TOP_Y + 0.1) / 2;
  const normals: [number, number][] = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    normals.push([Math.cos(a), Math.sin(a)]);
    jar.addShape(
      new CANNON.Box(new CANNON.Vec3(T, H, ri / 2 + T)),
      new CANNON.Vec3(Math.cos(a) * (ap + T), H, Math.sin(a) * (ap + T)),
      new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a),
    );
  }
  jar.addShape(new CANNON.Box(new CANNON.Vec3(0.1, 0.03, 0.1)), new CANNON.Vec3(0, FLOOR - 0.03, 0));
  world.addBody(jar);

  type Info = { born: number; reach: number; calm: number; mass: number }; // calm: số giây liền gần như đứng yên // reach: bán kính ngang của món, để giữ trong lòng hũ
  const bodies = new Map<THREE.Object3D, CANNON.Body>();
  const info = new Map<CANNON.Body, Info>();
  const box = new THREE.Box3(), part = new THREE.Box3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4();
  const size = new THREE.Vector3(), center = new THREE.Vector3(), minSize = new THREE.Vector3(0.002, 0.002, 0.002);

  function bodyFor(obj: THREE.Object3D) {
    // hộp bao trong hệ tọa độ của chính món (chưa xoay)
    obj.updateMatrixWorld(true);
    inv.copy(obj.matrixWorld).invert();
    box.makeEmpty();
    obj.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(part.copy(o.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)));
    });
    box.getSize(size).max(minSize);
    box.getCenter(center);
    const mass = Math.max(0.003, size.x * size.y * size.z * 900);
    const b = new CANNON.Body({ mass, linearDamping: 0.08, angularDamping: 0.35, sleepSpeedLimit: 0.02, sleepTimeLimit: 0.5 });
    const c = new CANNON.Vec3(center.x, center.y, center.z);
    const d = (size.x + size.z) / 2;
    const flatRound = Math.abs(size.x - size.z) / Math.max(size.x, size.z) < 0.18 && size.y < d * 0.6;
    if (flatRound) {
      const t = Math.max(0.0012, size.y / 2), ring = Math.max(0, d / 2 - t);
      b.addShape(new CANNON.Sphere(t), c);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        b.addShape(new CANNON.Sphere(t), new CANNON.Vec3(c.x + Math.cos(a) * ring, c.y, c.z + Math.sin(a) * ring));
      }
      if (ring > 3 * t) // bánh rộng: thêm vòng trong để không lọt món nhỏ qua giữa
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          b.addShape(new CANNON.Sphere(t), new CANNON.Vec3(c.x + Math.cos(a) * ring * 0.5, c.y, c.z + Math.sin(a) * ring * 0.5));
        }
    } else b.addShape(new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2)), c);
    return { b, reach: Math.min(ri * 0.8, Math.max(size.x, size.y, size.z) / 2) };
  }

  // Giữ món trong lòng hũ: lỡ bị đẩy ra ngoài thành hay xuống dưới đáy thì kéo vào và triệt tiêu vận tốc
  function contain(b: CANNON.Body, reach: number) {
    const p = b.position;
    if (p.y < TOP_Y + 0.06) {
      const lim = ap - Math.min(reach, ap * 0.7) * 0.75;
      let worst = 0;
      for (const [nx, nz] of normals) worst = Math.max(worst, p.x * nx + p.z * nz);
      if (worst > lim + 0.002) {
        const k = lim / worst;
        p.x *= k; p.z *= k;
        b.velocity.x = 0; b.velocity.z = 0;
      }
    }
    if (p.y < FLOOR) { p.y = FLOOR + 0.004; b.velocity.y = 0; }
    const v = b.velocity.length();
    if (v > MAX_V) b.velocity.scale(MAX_V / v, b.velocity);
    const w = b.angularVelocity.length();
    if (w > MAX_W) b.angularVelocity.scale(MAX_W / w, b.angularVelocity);
  }

  // Món đã nằm yên thì đóng băng thành vật tĩnh: món rơi sau va vào không làm cả đống rung lại (đống nhiều món
  // cùng động thì bộ giải lặp không bao giờ hội tụ hẳn nên rung lăn tăn mãi)
  const frozen = (b: CANNON.Body) => b.type === CANNON.Body.STATIC;
  function freeze(b: CANNON.Body) {
    b.type = CANNON.Body.STATIC; b.mass = 0; b.updateMassProperties();
    b.velocity.setZero(); b.angularVelocity.setZero();
  }
  function thaw(b: CANNON.Body) {
    const it = info.get(b)!;
    b.type = CANNON.Body.DYNAMIC; b.mass = it.mass; b.updateMassProperties();
    it.born = world.time - 1; it.calm = 0;
    b.wakeUp();
  }

  return {
    // Thả một món từ trên miệng hũ, hướng và chỗ rơi ngẫu nhiên; không sinh ra chồng lên món đang nằm ở miệng
    add(obj: THREE.Object3D) {
      const { b, reach } = bodyFor(obj);
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.012;
      let y = TOP_Y + 0.025;
      for (const o of bodies.values()) if (Math.abs(o.position.y - y) < 0.03) y = Math.max(y, o.position.y + 0.03);
      b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      b.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      b.velocity.set(0, -0.2, 0);
      b.angularVelocity.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      world.addBody(b);
      bodies.set(obj, b);
      info.set(b, { born: world.time, reach, calm: 0, mass: b.mass });
      obj.position.set(b.position.x, b.position.y, b.position.z);
      obj.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    },
    remove(obj: THREE.Object3D) {
      const b = bodies.get(obj);
      if (b) { world.removeBody(b); bodies.delete(obj); info.delete(b); }
      // món phía trên mất chỗ tựa thì phải rơi tiếp
      for (const o of bodies.values()) thaw(o);
    },
    step(dt: number) {
      if (!bodies.size) return;
      const h = dt * SLOW_MO;
      world.step(1 / 240, h, 12);
      for (const [o, b] of bodies) {
        if (frozen(b)) continue; // đã đặt vị trí lần cuối khi đóng băng
        const it = info.get(b)!;
        contain(b, it.reach);
        // rung lăn tăn tại chỗ (tựa giữa các món): gần đứng yên liền 0.3 s thì cho nằm yên hẳn, không chờ cannon tự ngủ
        if (b.sleepState !== CANNON.Body.SLEEPING) {
          it.calm = b.velocity.length() < 0.05 && b.angularVelocity.length() < 2 ? it.calm + h : 0;
          if ((world.time - it.born > 1.5 && it.calm > 0.4) || world.time - it.born > 5) b.sleep();
        }
        if (b.sleepState === CANNON.Body.SLEEPING) freeze(b);
        // vẽ theo vị trí nội suy giữa 2 bước mô phỏng, không bị giật khi bước mô phỏng lệch nhịp khung hình
        const ip = frozen(b) ? b.position : b.interpolatedPosition;
        const iq = frozen(b) ? b.quaternion : b.interpolatedQuaternion;
        o.position.set(ip.x, ip.y, ip.z);
        o.quaternion.set(iq.x, iq.y, iq.z, iq.w);
      }
    },
    // mọi món đã nằm yên (để tự đậy nắp, quay hũ)
    settled: () => [...bodies.values()].every(frozen),
  };
}
