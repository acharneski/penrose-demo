// Perpendicular-space acceptance window E_perp, Stage 4 Q(sqrt(5)) Galois-conjugate plot,
// and Stage 5 2D diffraction + angular-histogram spectrum renderer.

import { computeAlgebraicCoords } from '../math/algebra.js';
import { resizeHiDPICanvas } from './camera3d.js';

/**
 * Render the 2D perpendicular acceptance window (u, v) = E_perp.
 */
export function renderPerpWindow(
  canvas,
  {
    lattice,
    penroseData = null,
    usePenroseRhombi = false,
    windowRadius = 1.05,
    hoveredKey = null,
    selectedKey = null,
    mode = 'perp', // 'perp' | 'galois'
  }
) {
  const { ctx, width, height } = resizeHiDPICanvas(canvas);

  ctx.fillStyle = '#0c111d';
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;

  // Crosshair axes
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(width, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, height);
  ctx.stroke();

  const pts = usePenroseRhombi && penroseData ? penroseData.vertices : lattice.acceptedNodes;

  if (mode === 'galois') {
    // Stage 4: Plot (x_phys, x_conj) = (a + b*sqrt(5), a - b*sqrt(5))
    const scaleX = (width * 0.42) / 4.2;
    const scaleY = (height * 0.42) / 1.8;

    // Shaded horizontal acceptance band in conjugate space
    const bandH = 1.15 * scaleY;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(0, cy - bandH, width, bandH * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, cy - bandH);
    ctx.lineTo(width, cy - bandH);
    ctx.moveTo(0, cy + bandH);
    ctx.lineTo(width, cy + bandH);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const pt of pts) {
      const alg = computeAlgebraicCoords(pt.n);
      const sx = cx + alg.xPhys * scaleX;
      const sy = cy - alg.xConj * scaleY;
      const isSel = pt.key === selectedKey || pt.key === hoveredKey;
      ctx.beginPath();
      ctx.arc(sx, sy, isSel ? 5 : 2.3, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#38bdf8' : 'rgba(94, 234, 212, 0.78)';
      ctx.fill();
      if (isSel) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    ctx.font = '10.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('x = a + b√5 (physical)', 10, height - 8);
    ctx.fillText('x* = a − b√5 (conjugate)', 10, 16);
    return;
  }

  // Standard E_perp internal window plot (u, v)
  const scale = Math.min(width, height) * 0.28;

  // Acceptance window boundary
  ctx.save();
  if (usePenroseRhombi) {
    // Draw projected regular decagon window of [0,1]^5 in E_perp
    const decR = Math.sqrt(2 / 5) * 1.62 * scale;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const ang = (Math.PI * k) / 5 + Math.PI / 10;
      const x = cx + decR * Math.cos(ang);
      const y = cy - decR * Math.sin(ang);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, windowRadius * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();

  // Plot accepted vertices in internal space
  for (const pt of pts) {
    const sx = cx + pt.u * scale;
    const sy = cy - pt.v * scale;
    const isSel = pt.key === selectedKey || pt.key === hoveredKey;
    ctx.beginPath();
    ctx.arc(sx, sy, isSel ? 5.2 : 2.2, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#38bdf8' : 'rgba(253, 224, 71, 0.78)';
    ctx.fill();
    if (isSel) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Plot landmarks
  if (lattice.landmarks) {
    for (const lm of lattice.landmarks) {
      const sx = cx + lm.u * scale;
      const sy = cy - lm.v * scale;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = lm.color;
      ctx.fill();
    }
  }

  ctx.font = '10.5px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('E⊥ acceptance window (u, v)', 10, 16);
}

/**
 * Stage 5: Render 2D Diffraction Pattern S(kx, ky) + Pair-Difference Angular Histogram.
 */
export function renderRecoverySpectrum(canvas, { diffraction, angleHist }) {
  const { ctx, width, height } = resizeHiDPICanvas(canvas);

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, width, height);

  // Split: left 55% diffraction heatmap, right 45% angular histogram
  const splitX = Math.floor(width * 0.56);
  const diffSize = Math.min(splitX - 24, height - 38);
  const ox = Math.floor((splitX - diffSize) * 0.5);
  const oy = Math.floor((height - diffSize) * 0.5) + 8;

  const { gridSize, data, peakScore } = diffraction;
  const cell = diffSize / gridSize;

  for (let iy = 0; iy < gridSize; iy++) {
    for (let ix = 0; ix < gridSize; ix++) {
      const val = data[iy * gridSize + ix];
      // Log-compressed intensity for crisp Bragg peaks
      const norm = Math.min(1, Math.log1p(val * 45) / Math.log1p(45));
      if (norm < 0.04) continue;
      const r = Math.round(20 + 235 * Math.pow(norm, 1.3));
      const g = Math.round(55 + 185 * norm);
      const b = Math.round(90 + 140 * (1 - norm * 0.35));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(ox + ix * cell, oy + iy * cell, cell + 0.5, cell + 0.5);
    }
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeRect(ox, oy, diffSize, diffSize);

  ctx.font = '10.5px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`2D Diffraction S(k) · Bragg clarity ${Math.round(peakScore * 100)}%`, ox, oy - 7);

  // Right side: Pair-difference angular histogram (0..180 deg)
  const hx = splitX + 12;
  const hw = width - hx - 16;
  const hy = oy + 14;
  const hh = diffSize - 26;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`Pair-vector angles (peaks: ${angleHist.peakCount})`, hx, oy - 7);

  const bins = angleHist.hist.length;
  const barW = hw / bins;
  const maxV = Math.max(1, angleHist.maxVal);

  for (let i = 0; i < bins; i++) {
    const h = (angleHist.hist[i] / maxV) * hh;
    const isPeak = angleHist.hist[i] >= 0.45 * maxV && maxV > 3;
    ctx.fillStyle = isPeak ? '#fbbf24' : 'rgba(94, 234, 212, 0.48)';
    ctx.fillRect(hx + i * barW, hy + hh - h, Math.max(1.5, barW - 1.5), h);
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.moveTo(hx, hy + hh);
  ctx.lineTo(hx + hw, hy + hh);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.fillText('0°', hx, hy + hh + 14);
  ctx.fillText('90°', hx + hw * 0.46, hy + hh + 14);
  ctx.fillText('180°', hx + hw - 26, hy + hh + 14);
}
