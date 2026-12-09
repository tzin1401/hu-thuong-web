// Ráp hũ hoàn chỉnh từ cấu hình: vỏ hũ + nắp + món theo ô + phụ kiện + thiệp + đất nén.
// Dùng chung cho trình xem trực tiếp (Jar3D.tsx) và scripts/build-models.mjs.
import * as THREE from 'three';
import type { DecorCode, MenuCode } from '../catalog.ts';
import { buildCard, buildJarShell, buildPellets } from './jar.ts';
import { createMaterials, type Quality, type Textures } from './kit.ts';
import { PieceKit, decorPieces, plantPieces, slotPieces, xmasPieces, type Piece } from './pieces.ts';

export type JarSpec =
  | { kind: 'custom'; slots: MenuCode[]; decor?: DecorCode[] }
  | { kind: 'xmas'; decor?: DecorCode[] }
  | { kind: 'plant' };

export function piecesFor(kit: PieceKit, spec: JarSpec): Piece[] {
  if (spec.kind === 'plant') return plantPieces(kit);
  const base = spec.kind === 'xmas' ? xmasPieces(kit) : spec.slots.flatMap((c, i) => slotPieces(kit, c, i));
  return [...base, ...decorPieces(kit, spec.decor ?? [])];
}

// Dựng tĩnh toàn bộ (dùng cho file .glb và AR): mọi món đã nằm đúng chỗ
export function buildStatic(spec: JarSpec, quality: Quality = 'export', tex: Textures = {}, { extras = true }: { extras?: boolean } = {}) {
  const m = createMaterials(quality);
  const kit = new PieceKit(m);
  const root = new THREE.Group();
  root.name = 'hu-thuong';
  const shell = buildJarShell(m, tex, { lid: spec.kind !== 'plant' });
  root.add(shell.root);
  for (const p of piecesFor(kit, spec)) root.add(p.obj);
  // thiệp và viên đất nén đặt cạnh hũ; bỏ đi khi chỉ trưng hũ (trang chủ)
  if (extras && spec.kind !== 'plant') root.add(buildCard(m, tex).root);
  if (extras) root.add(buildPellets(m));
  return root;
}
