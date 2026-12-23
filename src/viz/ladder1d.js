// Stage 0 renderer: 1D <- 2D cut-and-project warmup.
// Shows the 2D square lattice Z^2, a tilted line + glowing acceptance strip,
// perpendicular drop-lines, and the resulting 1D Fibonacci / Sturmian interval sequence.

import { resizeHiDPICanvas } from './camera3d.js';

export function renderLadder1D(canvas, data, { stripHalfWidth, slope }) {
  const { ctx, width, height } = resizeHiDPICanvas(canvas);

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, width, height);

  // Split: top 74% is 2D grid + cutting strip; bottom 26% is the flattened 1D interval strip
  const topH = height * 0.74;
  const cx = width * 0.5;
  const cy = topH * 0.52;
  const scale = Math.min(width, topH) * 0.068;

  const toScreen = (x, y) => [cx + x * scale, cy - y * scale];

  const { cosA, sinA, allPoints, accepted, intervals, word, ratio } = data;
  const span = 12;

  // 1. Acceptance strip polygon around the line
  const nx = -sinA;
  const ny = cosA;
  const pA = toScreen(-span * cosA - nx * stripHalfWidth, -span * sinA - ny * stripHalfWidth);
  const pB = toScreen(span * cosA - nx * stripHalfWidth, span * sinA - ny * stripHalfWidth);
  const pC = toScreen(span * cosA + nx * stripHalfWidth, span * sinA + ny * stripHalfWidth);
  const pD = toScreen(-span * cosA + nx * stripHalfWidth, -span * sinA + ny * stripHalfWidth);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, topH);
  ctx.clip();

  ctx.beginPath();
  ctx.moveTo(pA[0], pA[1]);
  ctx.lineTo(pB[0], pB[1]);
  ctx.lineTo(pC[0], pC[1]);
  ctx.lineTo(pD[0], pD[1]);
  ctx.closePath();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.11)';
  ctx.fill();

  // Strip edges
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pA[0], pA[1]);
  ctx.lineTo(pB[0], pB[1]);
  ctx.moveTo(pD[0], pD[1]);
  ctx.lineTo(pC[0], pC[1]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center cutting line
  const l0 = toScreen(-span * cosA, -span * sinA);
  const l1 = toScreen(span * cosA, span * sinA);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(l0[0], l0[1]);
  ctx.lineTo(l1[0], l1[1]);
  ctx.stroke();

  // 2. Square lattice grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let i = -7; i <= 7; i++) {
    const [x0, y0] = toScreen(i, -7);
    const [x1, y1] = toScreen(i, 7);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    const [hx0, hy0] = toScreen(-7, i);
    const [hx1, hy1] = toScreen(7, i);
    ctx.beginPath();
    ctx.moveTo(hx0, hy0);
    ctx.lineTo(hx1, hy1);
    ctx.stroke();
  }

  // 3. Projection drop-lines from accepted lattice points to the 1D line
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
  ctx.lineWidth = 1.2;
  for (const pt of accepted) {
    const [sx, sy] = toScreen(pt.ix, pt.iy);
    const [px, py] = toScreen(pt.par * cosA, pt.par * sinA);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Projected dot on the line
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#5eead4';
    ctx.fill();
  }

  // 4. Lattice points
  for (const pt of allPoints) {
    const [sx, sy] = toScreen(pt.ix, pt.iy);
    ctx.beginPath();
    ctx.arc(sx, sy, pt.inStrip ? 4.2 : 2.1, 0, Math.PI * 2);
    ctx.fillStyle = pt.inStrip ? '#fde047' : 'rgba(148, 163, 184, 0.35)';
    ctx.fill();
  }
  ctx.restore();

  // 5. Bottom panel: Flattened 1D sequence showing Long (L) and Short (S) tiles
  const stripY = topH + (height - topH) * 0.46;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.beginPath();
  ctx.moveTo(0, topH);
  ctx.lineTo(width, topH);
  ctx.stroke();

  const barScale = Math.min(width * 0.062, 56);
  const lengths = intervals.map((it) => it.length);
  const minL = lengths.length ? Math.min(...lengths) : 0;
  const maxL = lengths.length ? Math.max(...lengths) : 0;
  const midL = 0.5 * (minL + maxL);
  const uniform = maxL - minL < 0.03;

  for (const it of intervals) {
    const x0 = cx + it.a.par * barScale;
    const x1 = cx + it.b.par * barScale;
    const isLong = uniform ? true : it.length >= midL;
    ctx.strokeStyle = uniform ? '#60a5fa' : isLong ? '#2dd4bf' : '#fb923c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0 + 2, stripY);
    ctx.lineTo(x1 - 2, stripY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x0, stripY, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
  }
  if (accepted.length) {
    const lastX = cx + accepted[accepted.length - 1].par * barScale;
    ctx.beginPath();
    ctx.arc(lastX, stripY, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
  }

  // Labels & Fibonacci word readout
  ctx.font = '11.5px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `1D Flattened Projection · slope = ${slope.toFixed(4)} · L/S ratio = ${ratio.toFixed(3)}`,
    16,
    topH + 22
  );
  ctx.fillStyle = '#e2e8f0';
  const trimmedWord = word.length > 42 ? word.slice(0, 42) + '…' : word;
  ctx.fillText(`Tile word: ${trimmedWord || '(widen strip)'}`, 16, height - 14);
}
