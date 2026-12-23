// 3D Shadow Q_3 renderer on HiDPI Canvas 2D:
// - Depth-sorted lattice edges & vertices
// - Translucent glowing 2D cutting plane + slab boundaries (z = +/- slabHalfThickness)
// - 5 basis vectors (e1..e5) with ghost-axis indicators for e4, e5
// - Permanently colored landmark vertices with labels

import { BASIS_COLORS, BASIS_LABELS, getProjectedBasis } from '../math/so5.js';
import { resizeHiDPICanvas } from './camera3d.js';

export function render3DShadow(
  canvas,
  camera,
  {
    lattice,
    M5,
    slabHalfThickness,
    showSlab = true,
    showEdges = true,
    showGhostAxes = true,
    showLandmarks = true,
    hoveredKey = null,
    selectedKey = null,
    veiled = false,
  }
) {
  const { ctx, width, height } = resizeHiDPICanvas(canvas);

  // Background gradient
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    20,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, '#121928');
  bg.addColorStop(1, '#090d16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (veiled) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('3D Parent Shadow Veiled', width * 0.5, height * 0.5 - 12);
    ctx.fillStyle = '#64748b';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      'Inspect the 2D projection & diffraction spectrum, then reveal.',
      width * 0.5,
      height * 0.5 + 14
    );
    ctx.restore();
    return { hitNodes: [] };
  }

  const projCache = new Map();
  const projectPt = (pt) => {
    let p = projCache.get(pt.key);
    if (!p) {
      p = camera.project(pt.x, pt.y, pt.z, width, height);
      projCache.set(pt.key, p);
    }
    return p;
  };

  // 1. Draw translucent cutting slab planes (back boundary, mid plane, front boundary)
  if (showSlab) {
    const R = 3.2;
    const drawPlane = (zVal, fill, stroke, dashed = false) => {
      const corners = [
        camera.project(-R, -R, zVal, width, height),
        camera.project(R, -R, zVal, width, height),
        camera.project(R, R, zVal, width, height),
        camera.project(-R, R, zVal, width, height),
      ];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(corners[0].sx, corners[0].sy);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].sx, corners[i].sy);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        if (dashed) ctx.setLineDash([5, 5]);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    };

    drawPlane(-slabHalfThickness, 'rgba(251, 191, 36, 0.035)', 'rgba(251, 191, 36, 0.22)', true);
    drawPlane(0, 'rgba(251, 191, 36, 0.06)', 'rgba(251, 191, 36, 0.42)', false);
    drawPlane(slabHalfThickness, 'rgba(251, 191, 36, 0.035)', 'rgba(251, 191, 36, 0.22)', true);
  }

  // 2. Depth-sorted edges
  if (showEdges && lattice.edges3D.length > 0) {
    const drawEdges = lattice.edges3D.map((e) => {
      const pa = projectPt(e.a);
      const pb = projectPt(e.b);
      return { e, pa, pb, depth: 0.5 * (pa.depth + pb.depth) };
    });
    drawEdges.sort((a, b) => b.depth - a.depth);

    ctx.lineCap = 'round';
    for (const { e, pa, pb, depth } of drawEdges) {
      const depthFade = Math.max(0.14, Math.min(1, 1.35 - depth / 14));
      ctx.beginPath();
      ctx.moveTo(pa.sx, pa.sy);
      ctx.lineTo(pb.sx, pb.sy);
      if (e.inSlab && showSlab) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.52 * depthFade).toFixed(3)})`;
        ctx.lineWidth = 1.45;
      } else {
        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.22 * depthFade).toFixed(3)})`;
        ctx.lineWidth = 0.9;
      }
      ctx.stroke();
    }
  }

  // 3. Depth-sorted lattice vertices
  const hitNodes = [];
  const drawNodes = lattice.nodes3D.map((pt) => {
    const p = projectPt(pt);
    return { pt, p };
  });
  drawNodes.sort((a, b) => b.p.depth - a.p.depth);

  for (const { pt, p } of drawNodes) {
    const depthFade = Math.max(0.18, Math.min(1, 1.35 - p.depth / 14));
    const isSel = pt.key === selectedKey || pt.key === hoveredKey;
    const rad = isSel ? 5.5 : pt.inSlab && showSlab ? 3.2 : 1.9;

    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
    if (isSel) {
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (pt.inSlab && showSlab) {
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.92 * depthFade).toFixed(3)})`;
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(148, 163, 184, ${(0.35 * depthFade).toFixed(3)})`;
      ctx.fill();
    }

    hitNodes.push({ key: pt.key, pt, sx: p.sx, sy: p.sy });
  }

  // 4. Five basis vectors e1..e5 (with ghost-axis badges when hidden)
  if (showGhostAxes) {
    const basis = getProjectedBasis(M5);
    const origin = camera.project(0, 0, 0, width, height);
    const axisScale = 1.55;

    for (const b of basis) {
      const color = BASIS_COLORS[b.index];
      const label = BASIS_LABELS[b.index];
      if (b.len3 > 0.04) {
        const tip = camera.project(
          b.p3[0] * axisScale,
          b.p3[1] * axisScale,
          b.p3[2] * axisScale,
          width,
          height
        );
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(origin.sx, origin.sy);
        ctx.lineTo(tip.sx, tip.sy);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Arrowhead
        const ang = Math.atan2(tip.sy - origin.sy, tip.sx - origin.sx);
        const head = 7;
        ctx.beginPath();
        ctx.moveTo(tip.sx, tip.sy);
        ctx.lineTo(tip.sx - head * Math.cos(ang - 0.42), tip.sy - head * Math.sin(ang - 0.42));
        ctx.lineTo(tip.sx - head * Math.cos(ang + 0.42), tip.sy - head * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Label
        ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
        ctx.fillStyle = color;
        ctx.fillText(label, tip.sx + 7, tip.sy + 4);
        ctx.restore();
      }
    }

    // Bottom-left basis strength legend showing visible 3D length vs hidden perp length
    ctx.save();
    const lx = 14;
    let ly = height - 16 - 5 * 16;
    ctx.font = '11px ui-monospace, SFMono-Regular, monospace';
    for (const b of basis) {
      const color = BASIS_COLORS[b.index];
      const pct = Math.round(b.len3 * 100);
      ctx.fillStyle = color;
      ctx.fillText(BASIS_LABELS[b.index], lx, ly + 10);
      // Bar background
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(lx + 24, ly + 2, 54, 7);
      // Bar fill
      ctx.fillStyle = b.len3 < 0.05 ? 'rgba(148, 163, 184, 0.35)' : color;
      ctx.fillRect(lx + 24, ly + 2, Math.max(2, 54 * b.len3), 7);
      ctx.fillStyle = b.len3 < 0.05 ? '#64748b' : '#cbd5e1';
      ctx.fillText(b.len3 < 0.05 ? 'ghost' : `${pct}%`, lx + 84, ly + 10);
      ly += 16;
    }
    ctx.restore();
  }

  // 5. Permanently colored landmark vertices
  if (showLandmarks && lattice.landmarks) {
    for (const lm of lattice.landmarks) {
      const p = camera.project(lm.x, lm.y, lm.z, width, height);
      const isSel = lm.key === selectedKey || lm.key === hoveredKey;

      ctx.save();
      // Subtle glow ring
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, isSel ? 9 : 6.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = lm.color;
      ctx.lineWidth = isSel ? 2.6 : 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = lm.color;
      ctx.fill();

      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = lm.color;
      ctx.fillText(lm.label, p.sx + 9, p.sy - 6);
      ctx.restore();

      hitNodes.push({ key: lm.key, pt: lm, sx: p.sx, sy: p.sy });
    }
  }

  return { hitNodes };
}
