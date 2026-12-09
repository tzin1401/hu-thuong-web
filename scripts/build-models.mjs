// Dựng 37 file .glb cho AR trên Android (Scene Viewer cần URL) và ảnh dự phòng.
// Hình khối lấy từ src/lib/jar3d (dùng chung với trình xem trực tiếp). Chạy: npm run models → public/models
// File tĩnh không có logo/chữ trên thiệp vì Node không có canvas; trình xem trực tiếp và AR iPhone thì có.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { buildStatic } from '../src/lib/jar3d/scene.ts';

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

const ORDER = ['cookie', 'dau-bong-hoa', 'macaron', 'marshmallow', 'do-rieng'];
const exporter = new GLTFExporter();
const outDir = join(import.meta.dirname, '..', 'public', 'models');
mkdirSync(outDir, { recursive: true });

async function write(name, spec) {
  const s = new THREE.Scene();
  s.add(buildStatic(spec));
  const buf = await exporter.parseAsync(s, { binary: true });
  let tris = 0;
  s.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (buf.byteLength > 3 * 1024 * 1024 || tris > 120000) throw new Error(`${name} vượt giới hạn: ${buf.byteLength} byte, ${tris} tam giác`);
  writeFileSync(join(outDir, name), Buffer.from(buf));
  return { name, kb: Math.round(buf.byteLength / 1024), tris: Math.round(tris) };
}

// 35 tổ hợp 3 ô từ 5 lựa chọn, không tính thứ tự
const results = [];
for (let a = 0; a < 5; a++) for (let b = a; b < 5; b++) for (let c = b; c < 5; c++) {
  const o = [ORDER[a], ORDER[b], ORDER[c]];
  results.push(await write(`hu_${o.join('_')}.glb`, { kind: 'custom', slots: o }));
}
console.assert(results.length === 35, 'phải có 35 tổ hợp');
results.push(await write('hu_giang-sinh.glb', { kind: 'xmas' }));
results.push(await write('hu_chau-cay.glb', { kind: 'plant' }));
console.table(results.slice(0, 5).concat(results.slice(-2)));
// Mã phiên bản theo nội dung file: đổi mô hình thì đường dẫn đổi, trình duyệt không dùng bản cũ trong bộ nhớ đệm
const versionHash = createHash('sha256');
for (const r of results) versionHash.update(r.name).update(readFileSync(join(outDir, r.name)));
const version = versionHash.digest('hex').slice(0, 10);
writeFileSync(join(import.meta.dirname, '..', 'src', 'lib', 'models-version.ts'),
  `// Tự sinh bởi scripts/build-models.mjs, không sửa tay.
export const MODELS_VERSION = '${version}';
`);
console.log('MODELS_VERSION =', version);
console.log('lớn nhất', Math.max(...results.map((r) => r.kb)), 'KB,', Math.max(...results.map((r) => r.tris)), 'tam giác');
