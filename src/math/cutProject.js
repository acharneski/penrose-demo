// Cut-and-project lattice generators:
// 1. 2D -> 1D (Stage 0 Fibonacci / Sturmian warmup)
// 2. 5D -> 3D -> 2D BFS generator for arbitrary SO(5) frames (Stages 1-5)
// 3. Exact de Bruijn pentagrid P3 Penrose rhomb generator in Z^5 coordinates

import { matVec } from './vec.js';
import { M_PENROSE } from './so5.js';

export const PHI = (1 + Math.sqrt(5)) / 2;

// Fixed landmark vertices in Z^5 that stay permanently colored across all rotations
export const LANDMARKS = [
  { n: [0, 0, 0, 0, 0], label: '0', color: '#ffffff' },
  { n: [1, 0, 0, 0, 0], label: 'e₁', color: '#5eead4' },
  { n: [0, 1, 0, 0, 0], label: 'e₂', color: '#60a5fa' },
  { n: [0, 0, 1, 0, 0], label: 'e₃', color: '#c084fc' },
  { n: [0, 0, 0, 1, 0], label: 'e₄', color: '#fbbf24' },
  { n: [0, 0, 0, 0, 1], label: 'e₅', color: '#fb7185' },
  { n: [1, 1, 0, 0, 0], label: 'e₁+e₂', color: '#34d399' },
  { n: [1, 0, 0, 1, 0], label: 'e₁+e₄', color: '#f59e0b' },
  { n: [0, 1, 0, 0, 1], label: 'e₂+e₅', color: '#f472b6' },
];

function key5(n) {
  return `${n[0]},${n[1]},${n[2]},${n[3]},${n[4]}`;
}

/**
 * Project a Z^5 integer point n with shift gamma through frame M5.
 */
export function projectPoint5(M5, n, gamma = [0, 0, 0, 0, 0]) {
  const shifted = [
    n[0] - gamma[0],
    n[1] - gamma[1],
    n[2] - gamma[2],
    n[3] - gamma[3],
    n[4] - gamma[4],
  ];
  const p = matVec(M5, shifted);
  return {
    n,
    key: key5(n),
    x: p[0],
    y: p[1],
    z: p[2],
    u: p[3],
    v: p[4],
    r2: Math.hypot(p[0], p[1]),
    rPerp: Math.hypot(p[3], p[4]),
  };
}

/**
 * BFS cut-and-project generator for Z^5 -> Q_3 -> Q_2.
 * Returns accepted vertices, edges, 3D-visible vertices, and persistent landmarks.
 */
export function generateCutProject5D({
  M5,
  gamma = [0.1, 0.1, 0.1, 0.1, 0.1],
  physRadius = 3.2,
  zRadius = 2.6,
  slabHalfThickness = 0.55,
  windowRadius = 1.05,
  maxNodes = 1400,
  includeExtraDims = true,
}) {
  const visited = new Map();
  const queue = [];

  const start = gamma.map((g) => Math.round(g));
  const startKey = key5(start);
  const startProj = projectPoint5(M5, start, gamma);
  visited.set(startKey, startProj);
  queue.push(startProj);

  const dims = includeExtraDims ? 5 : 3;
  // Slightly wider search envelope so BFS doesn't get pinched off by narrow windows
  const searchWindow = Math.max(windowRadius + 0.85, 1.35);
  const searchPhys = physRadius + 0.9;
  const searchZ = zRadius + 0.9;

  let head = 0;
  while (head < queue.length && visited.size < maxNodes) {
    const cur = queue[head++];
    for (let k = 0; k < dims; k++) {
      for (const dir of [-1, 1]) {
        const nextN = cur.n.slice();
        nextN[k] += dir;
        const kStr = key5(nextN);
        if (visited.has(kStr)) continue;
        const proj = projectPoint5(M5, nextN, gamma);
        if (proj.r2 <= searchPhys && Math.abs(proj.z) <= searchZ && proj.rPerp <= searchWindow) {
          visited.set(kStr, proj);
          queue.push(proj);
        }
      }
    }
  }

  // Filter into visible 3D lattice nodes and slab-accepted 2D nodes
  const nodes3D = [];
  const nodeMap3D = new Map();
  const acceptedNodes = [];
  const acceptedMap = new Map();

  for (const pt of visited.values()) {
    const in3D = pt.r2 <= physRadius && Math.abs(pt.z) <= zRadius && pt.rPerp <= windowRadius;
    if (in3D) {
      pt.inSlab = Math.abs(pt.z) <= slabHalfThickness;
      nodes3D.push(pt);
      nodeMap3D.set(pt.key, pt);
      if (pt.inSlab) {
        acceptedNodes.push(pt);
        acceptedMap.set(pt.key, pt);
      }
    }
  }

  // Build edges among 3D visible nodes
  const edges3D = [];
  const edges2D = [];
  for (const pt of nodes3D) {
    for (let k = 0; k < dims; k++) {
      const nbN = pt.n.slice();
      nbN[k] += 1;
      const nb = nodeMap3D.get(key5(nbN));
      if (nb) {
        const edge = { a: pt, b: nb, dim: k, inSlab: pt.inSlab && nb.inSlab };
        edges3D.push(edge);
        if (edge.inSlab) edges2D.push(edge);
      }
    }
  }

  // Build 2-faces (quads) for accepted 2D nodes (used for non-Penrose orientations)
  const quads2D = [];
  for (const pt of acceptedNodes) {
    for (let i = 0; i < dims; i++) {
      for (let j = i + 1; j < dims; j++) {
        const nA = pt.n.slice();
        nA[i] += 1;
        const nB = pt.n.slice();
        nB[j] += 1;
        const nAB = nA.slice();
        nAB[j] += 1;
        const pA = acceptedMap.get(key5(nA));
        const pB = acceptedMap.get(key5(nB));
        const pAB = acceptedMap.get(key5(nAB));
        if (pA && pB && pAB) {
          // Cross product area in 2D to skip degenerate/zero-area faces
          const ax = pA.x - pt.x,
            ay = pA.y - pt.y;
          const bx = pB.x - pt.x,
            by = pB.y - pt.y;
          const area = Math.abs(ax * by - ay * bx);
          if (area > 0.08) {
            quads2D.push({
              verts: [pt, pA, pAB, pB],
              i,
              j,
              area,
              kind: 'quad',
            });
          }
        }
      }
    }
  }

  // Always compute persistent landmarks regardless of window/slab clipping
  const landmarks = LANDMARKS.map((lm) => {
    const p = projectPoint5(M5, lm.n, gamma);
    p.label = lm.label;
    p.color = lm.color;
    p.inSlab = Math.abs(p.z) <= slabHalfThickness;
    p.inWindow = p.rPerp <= windowRadius;
    return p;
  });

  return {
    nodes3D,
    edges3D,
    acceptedNodes,
    edges2D,
    quads2D,
    landmarks,
  };
}

/**
 * Exact de Bruijn pentagrid P3 Penrose rhomb tiling generator.
 * Produces exact Z^5 vertices and non-overlapping thick (72 deg) & thin (36 deg) rhombi,
 * then projects them through any M5 frame (so they morph smoothly if desired, and are exact at M_PENROSE).
 */
export const DEFAULT_PENROSE_GAMMA = [0.13, -0.27, 0.31, -0.19, 0.02]; // sum = 0, generic P3 Penrose

export function generateExactPenroseRhombi({
  M5 = M_PENROSE,
  gamma = DEFAULT_PENROSE_GAMMA,
  gridRange = 5,
  physRadius = 4.6,
}) {
  // 5 unit star vectors in the Penrose plane (rows 0, 1 of M_PENROSE scaled by sqrt(5/2))
  const e = [];
  for (let k = 0; k < 5; k++) {
    const ang = (2 * Math.PI * k) / 5;
    e.push([Math.cos(ang), Math.sin(ang)]);
  }

  const vertMap = new Map();
  const rhombi = [];
  const edgeSet = new Map();

  function getOrAddVert(n) {
    const k = key5(n);
    let v = vertMap.get(k);
    if (!v) {
      v = projectPoint5(M5, n, gamma);
      vertMap.set(k, v);
    }
    return v;
  }

  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) {
      const det = e[i][0] * e[j][1] - e[i][1] * e[j][0];
      if (Math.abs(det) < 1e-9) continue;

      // Determine thick vs thin rhombus from angular separation |j - i| mod 5
      const sep = Math.min(j - i, 5 - (j - i));
      // Adjacent vectors (sep === 1) form 72 deg -> thick rhombus; sep === 2 forms 144/36 deg -> thin rhombus
      const isThick = sep === 1;

      for (let ki = -gridRange; ki <= gridRange; ki++) {
        for (let kj = -gridRange; kj <= gridRange; kj++) {
          // Solve x . e[i] + gamma[i] = ki, x . e[j] + gamma[j] = kj
          const bi = ki - gamma[i];
          const bj = kj - gamma[j];
          const x = (bi * e[j][1] - bj * e[i][1]) / det;
          const y = (e[i][0] * bj - e[j][0] * bi) / det;

          // Quick radial filter in pentagrid space
          if (Math.hypot(x, y) > physRadius * 1.15) continue;

          // Compute base integer coordinate n in Z^5
          const n = [0, 0, 0, 0, 0];
          for (let m = 0; m < 5; m++) {
            if (m === i) n[m] = ki;
            else if (m === j) n[m] = kj;
            else n[m] = Math.ceil(x * e[m][0] + y * e[m][1] + gamma[m]);
          }

          const n0 = n.slice();
          const n1 = n.slice();
          n1[i] += 1;
          const n2 = n1.slice();
          n2[j] += 1;
          const n3 = n.slice();
          n3[j] += 1;

          // Check projected center before registering vertices in vertMap
          const p0 = projectPoint5(M5, n0, gamma);
          const p1 = projectPoint5(M5, n1, gamma);
          const p2 = projectPoint5(M5, n2, gamma);
          const p3 = projectPoint5(M5, n3, gamma);
          const cx = 0.25 * (p0.x + p1.x + p2.x + p3.x);
          const cy = 0.25 * (p0.y + p1.y + p2.y + p3.y);
          if (Math.hypot(cx, cy) > physRadius) continue;

          const v0 = getOrAddVert(n0);
          const v1 = getOrAddVert(n1);
          const v2 = getOrAddVert(n2);
          const v3 = getOrAddVert(n3);

          rhombi.push({
            verts: [v0, v1, v2, v3],
            cx,
            cy,
            i,
            j,
            kind: isThick ? 'thick' : 'thin',
          });

          // Collect unique edges
          const pairs = [
            [v0, v1, i],
            [v1, v2, j],
            [v3, v2, i],
            [v0, v3, j],
          ];
          for (const [a, b, dim] of pairs) {
            const ek = a.key < b.key ? `${a.key}|${b.key}` : `${b.key}|${a.key}`;
            if (!edgeSet.has(ek)) {
              edgeSet.set(ek, { a, b, dim, inSlab: true });
            }
          }
        }
      }
    }
  }

  return {
    vertices: Array.from(vertMap.values()),
    rhombi,
    edges: Array.from(edgeSet.values()),
  };
}

/**
 * Stage 0: 2D -> 1D cut-and-project generator (square lattice Z^2 sliced by a line of slope m).
 */
export function generateCutProject1D({
  slope = 1 / PHI,
  stripHalfWidth = 0.55,
  range = 7,
  offset = 0.12,
}) {
  const angle = Math.atan(slope);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const allPoints = [];
  const accepted = [];

  for (let ix = -range; ix <= range; ix++) {
    for (let iy = -range; iy <= range; iy++) {
      // Parallel coordinate along line, perpendicular distance to line
      const par = ix * cosA + iy * sinA;
      const perp = -ix * sinA + iy * cosA - offset;
      const inStrip = Math.abs(perp) <= stripHalfWidth;
      const pt = { ix, iy, par, perp, inStrip };
      allPoints.push(pt);
      if (inStrip) accepted.push(pt);
    }
  }

  accepted.sort((a, b) => a.par - b.par);

  // Compute consecutive intervals along the 1D projected line
  const intervals = [];
  for (let i = 0; i < accepted.length - 1; i++) {
    const d = accepted[i + 1].par - accepted[i].par;
    intervals.push({
      a: accepted[i],
      b: accepted[i + 1],
      length: d,
    });
  }

  // Classify short vs long intervals (for Fibonacci / Sturmian display)
  const lengths = intervals.map((it) => it.length);
  const minL = lengths.length ? Math.min(...lengths) : 0;
  const maxL = lengths.length ? Math.max(...lengths) : 0;
  const midL = 0.5 * (minL + maxL);
  const word = intervals
    .map((it) => {
      if (maxL - minL < 0.03) return 'M';
      return it.length >= midL ? 'L' : 'S';
    })
    .join('');

  return {
    angle,
    cosA,
    sinA,
    allPoints,
    accepted,
    intervals,
    word,
    ratio: minL > 1e-6 ? maxL / minL : 1,
  };
}
