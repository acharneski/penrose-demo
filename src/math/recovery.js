// Stage 5: "Hide the Orientation" — progressive observation degradation & recovery probes.
//
// Degradation pipeline:
//   exact -> windowed -> quantized -> noisy + dropout
//
// Recovery probes:
//   1. 2D Structure Factor / Diffraction Pattern S(kx, ky) = |sum exp(-i (kx x + ky y))|^2 / N^2
//   2. Nearest-neighbor Pair-Difference Angular Histogram (0..180 deg) to detect hidden symmetry order

// Deterministic PRNG (Mulberry32) so slider adjustments feel stable
function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Apply progressive observation degradation to a 2D point cloud.
 */
export function degradePoints(
  points,
  {
    mode = 'exact', // 'exact' | 'windowed' | 'quantized' | 'noisy'
    quantStep = 0.22,
    noiseAmp = 0.14,
    dropoutRate = 0.32,
    seed = 1337,
  }
) {
  const rand = mulberry32(seed);
  const out = [];

  for (const pt of points) {
    // Windowed mode drops points with larger perpendicular radius
    if ((mode === 'windowed' || mode === 'quantized' || mode === 'noisy') && pt.rPerp > 0.95) {
      continue;
    }
    if (mode === 'noisy' && rand() < dropoutRate) {
      continue;
    }

    let x = pt.x;
    let y = pt.y;

    if (mode === 'quantized' || mode === 'noisy') {
      x = Math.round(x / quantStep) * quantStep;
      y = Math.round(y / quantStep) * quantStep;
    }
    if (mode === 'noisy') {
      // Box-Muller-like sum of two uniforms for lightweight centered noise
      const jx = (rand() + rand() - 1) * noiseAmp;
      const jy = (rand() + rand() - 1) * noiseAmp;
      x += jx;
      y += jy;
    }

    out.push({ x, y, orig: pt });
  }

  return out;
}

/**
 * Compute 2D diffraction intensity S(kx, ky) on a gridSize x gridSize grid.
 * Returns normalized intensity array [0..1] and peak sharpness metric.
 */
export function computeDiffraction2D(points, { gridSize = 48, kMax = 12 } = {}) {
  const N = points.length;
  const data = new Float32Array(gridSize * gridSize);
  if (N === 0) return { gridSize, data, peakScore: 0, peaks: [] };

  // Subsample if huge to keep interactive
  const step = N > 320 ? Math.ceil(N / 320) : 1;
  const xs = [];
  const ys = [];
  for (let i = 0; i < N; i += step) {
    xs.push(points[i].x);
    ys.push(points[i].y);
  }
  const M = xs.length;
  const invM2 = 1 / (M * M);

  let maxNonCenter = 0;
  let sumNonCenter = 0;
  let countNonCenter = 0;

  for (let iy = 0; iy < gridSize; iy++) {
    const ky = ((iy / (gridSize - 1)) * 2 - 1) * kMax;
    for (let ix = 0; ix < gridSize; ix++) {
      const kx = ((ix / (gridSize - 1)) * 2 - 1) * kMax;
      let re = 0;
      let im = 0;
      for (let j = 0; j < M; j++) {
        const ph = kx * xs[j] + ky * ys[j];
        re += Math.cos(ph);
        im -= Math.sin(ph);
      }
      const val = (re * re + im * im) * invM2;
      data[iy * gridSize + ix] = val;

      const kr = Math.hypot(kx, ky);
      if (kr > 1.4) {
        if (val > maxNonCenter) maxNonCenter = val;
        sumNonCenter += val;
        countNonCenter++;
      }
    }
  }

  const meanBg = countNonCenter > 0 ? sumNonCenter / countNonCenter : 1e-6;
  const peakScore = Math.min(1, maxNonCenter / (meanBg + 1e-6) / 22);

  return {
    gridSize,
    data,
    maxNonCenter,
    peakScore,
  };
}

/**
 * Compute pair-difference angular histogram (0..180 deg) among nearby points
 * to detect dominant lattice directions.
 */
export function computeAngleHistogram(points, { bins = 36, maxDist = 1.35 } = {}) {
  const hist = new Float32Array(bins);
  const N = Math.min(points.length, 260);
  const maxD2 = maxDist * maxDist;
  const minD2 = 0.25 * 0.25;

  for (let i = 0; i < N; i++) {
    const ax = points[i].x;
    const ay = points[i].y;
    for (let j = i + 1; j < N; j++) {
      const dx = points[j].x - ax;
      const dy = points[j].y - ay;
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2 || d2 > maxD2) continue;
      let ang = Math.atan2(dy, dx);
      if (ang < 0) ang += Math.PI;
      if (ang >= Math.PI) ang -= Math.PI;
      const b = Math.min(bins - 1, Math.floor((ang / Math.PI) * bins));
      hist[b] += 1;
    }
  }

  let maxVal = 0;
  for (let i = 0; i < bins; i++) {
    if (hist[i] > maxVal) maxVal = hist[i];
  }

  // Count prominent peaks above 45% of max
  let peakCount = 0;
  if (maxVal > 3) {
    for (let i = 0; i < bins; i++) {
      const prev = hist[(i - 1 + bins) % bins];
      const next = hist[(i + 1) % bins];
      if (hist[i] >= prev && hist[i] >= next && hist[i] >= 0.45 * maxVal) {
        peakCount++;
      }
    }
  }

  return { hist, maxVal, peakCount };
}
