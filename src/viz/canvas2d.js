// 2D Projected Slice E_parallel renderer on HiDPI Canvas 2D:
// - Renders either BFS quads/edges/points or exact P3 Penrose thick/thin rhombi
// - Draws the 5-star basis shadow rosette in the bottom-left corner
// - Supports linked hover/selection hit-testing and Stage 5 degraded point clouds

import { BASIS_COLORS, BASIS_LABELS, getProjectedBasis } from '../math/so5.js';
import { resizeHiDPICanvas } from './camera3d.js';

export function render2DSlice(
  canvas,
  {
    lattice,
    penroseData = null,
    M5,
    usePenroseRhombi = false,
    showRhombi = true,
    showEdges = true,
    showLandmarks = true,
    showBasisRosette = true,
    zoom = 1.0,
    hoveredKey = null,
    selectedKey = null,
    degradedPoints = null, // Stage 5 point cloud
    quantGridStep = null,
  }
) {
  const { ctx, width, height } = resizeHiDPICanvas(canvas);

  // Dark canvas background
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min(width, height) * 0.115 * zoom;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const toScreen = (x, y) => [cx + x * scale, cy - y * scale];

  // Optional quantization grid in Stage 5
  if (quantGridStep && quantGridStep > 0) {
    const pxStep = quantGridStep * scale;
    if (pxStep >= 6) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let x = cx % pxStep; x < width; x += pxStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = cy % pxStep; y < height; y += pxStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Stage 5: Degraded 2D observation mode
  if (degradedPoints) {
    ctx.save();
    for (const pt of degradedPoints) {
      const [sx, sy] = toScreen(pt.x, pt.y);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(94, 234, 212, 0.85)';
      ctx.fill();
    }
    ctx.restore();
    return { hitNodes: [] };
  }

  const hitNodes = [];

  // 1. Draw 2D tiles (exact P3 Penrose rhombi OR general BFS quads)
  if (showRhombi) {
    const tiles = usePenroseRhombi && penroseData ? penroseData.rhombi : lattice.quads2D;
    for (const tile of tiles) {
      const pts = tile.verts.map((v) => toScreen(v.x, v.y));
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();

      if (tile.kind === 'thick') {
        ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
      } else if (tile.kind === 'thin') {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.24)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      } else {
        ctx.fillStyle = 'rgba(96, 165, 250, 0.14)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      }
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  // 2. Draw 2D projected edges
  if (showEdges && !(usePenroseRhombi && showRhombi)) {
    const edges = usePenroseRhombi && penroseData ? penroseData.edges : lattice.edges2D;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
    ctx.lineWidth = 1.25;
    for (const e of edges) {
      const [ax, ay] = toScreen(e.a.x, e.a.y);
      const [bx, by] = toScreen(e.b.x, e.b.y);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Draw 2D projected vertices
  const verts = usePenroseRhombi && penroseData ? penroseData.vertices : lattice.acceptedNodes;
  for (const pt of verts) {
    const [sx, sy] = toScreen(pt.x, pt.y);
    const isSel = pt.key === selectedKey || pt.key === hoveredKey;
    ctx.beginPath();
    ctx.arc(sx, sy, isSel ? 5.5 : 2.3, 0, Math.PI * 2);
    if (isSel) {
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else {
      ctx.fillStyle = usePenroseRhombi ? 'rgba(226, 232, 240, 0.72)' : 'rgba(253, 224, 71, 0.85)';
      ctx.fill();
    }
    hitNodes.push({ key: pt.key, pt, sx, sy });
  }

  // 4. Persistent landmarks projected onto 2D
  if (showLandmarks && lattice.landmarks) {
    for (const lm of lattice.landmarks) {
      const [sx, sy] = toScreen(lm.x, lm.y);
      const isSel = lm.key === selectedKey || lm.key === hoveredKey;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, isSel ? 8.5 : 5.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 14, 23, 0.78)';
      ctx.fill();
      ctx.strokeStyle = lm.color;
      ctx.lineWidth = isSel ? 2.6 : 1.7;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = lm.color;
      ctx.fill();

      ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = lm.color;
      ctx.fillText(lm.label, sx + 8, sy - 5);
      ctx.restore();

      hitNodes.push({ key: lm.key, pt: lm, sx, sy });
    }
  }

  // 5. Basis 2D shadow rosette (bottom-left inset)
  if (showBasisRosette) {
    const basis = getProjectedBasis(M5);
    const rx = 56;
    const ry = height - 56;
    const rLen = 34;

    ctx.save();
    ctx.beginPath();
    ctx.arc(rx, ry, rLen + 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (const b of basis) {
      if (b.len2 < 0.04) continue;
      const ex = rx + b.p2[0] * rLen;
      const ey = ry - b.p2[1] * rLen;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = BASIS_COLORS[b.index];
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = BASIS_COLORS[b.index];
      ctx.fill();
    }

    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('2D basis shadows', rx, ry + rLen + 22);
    ctx.restore();
  }

  return { hitNodes };
}
