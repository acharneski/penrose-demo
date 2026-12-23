// Continuous SO(5) rotation engine connecting I_5 (ordinary 3D cubic lattice)
// to M_Penrose (5-fold Penrose cut-and-project orthonormal frame).
//
// M(theta4, theta5) = exp(theta4 * alpha1 * B1) * exp(theta5 * alpha2 * B2)
// where B1, B2 are the two orthogonal rank-2 skew-symmetric generators of log(M_Penrose).
// At (0, 0): M = I_5 exactly.
// At (1, 1): M = M_Penrose exactly.
// For all (theta4, theta5): M^T M = I_5 and det(M) = +1.

import {
  dot,
  matIdentity,
  matMul,
  matTranspose,
  matVec,
  norm,
  normalize,
  scale,
  sub,
} from './vec.js';

function det5(M) {
  // Gaussian elimination with partial pivoting for 5x5 determinant
  const A = M.map((r) => r.slice());
  let sign = 1;
  for (let i = 0; i < 5; i++) {
    let pivot = i;
    for (let r = i + 1; r < 5; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[pivot][i])) pivot = r;
    }
    if (Math.abs(A[pivot][i]) < 1e-15) return 0;
    if (pivot !== i) {
      [A[i], A[pivot]] = [A[pivot], A[i]];
      sign = -sign;
    }
    for (let r = i + 1; r < 5; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < 5; c++) A[r][c] -= f * A[i][c];
    }
  }
  let d = sign;
  for (let i = 0; i < 5; i++) d *= A[i][i];
  return d;
}

// Construct the canonical 5-fold Penrose orthonormal frame M_Penrose in SO(5)
// Rows 0, 1: E_parallel (2D Penrose plane)
// Row 2:     d = (1,1,1,1,1)/sqrt(5) (3D slice normal)
// Rows 3, 4: E_perp_internal (2D Galois-conjugate plane)
export function buildPenroseFrame() {
  const s25 = Math.sqrt(2 / 5);
  const s15 = 1 / Math.sqrt(5);
  const u1 = [];
  const u2 = [];
  const d = [];
  const v1 = [];
  const v2 = [];

  for (let k = 0; k < 5; k++) {
    const a1 = (2 * Math.PI * k) / 5;
    const a2 = (4 * Math.PI * k) / 5;
    u1.push(s25 * Math.cos(a1));
    u2.push(s25 * Math.sin(a1));
    d.push(s15);
    v1.push(s25 * Math.cos(a2));
    v2.push(s25 * Math.sin(a2));
  }

  const M = [u1, u2, d, v1, v2];
  // Ensure det(M) = +1 so M is in SO(5)
  if (det5(M) < 0) {
    M[4] = M[4].map((x) => -x);
  }
  return M;
}

// Symmetric 5x5 Jacobi eigensolver: returns { values: number[5], vectors: number[5][5] (columns) }
function jacobiSymmetric5(S) {
  const A = S.map((r) => r.slice());
  const V = matIdentity(5);
  for (let sweep = 0; sweep < 40; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < 5; p++) {
      for (let q = p + 1; q < 5; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) > maxOff) maxOff = Math.abs(apq);
        if (Math.abs(apq) < 1e-15) continue;
        const tau = (A[q][q] - A[p][p]) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        const app = A[p][p];
        const aqq = A[q][q];
        A[p][p] = app - t * apq;
        A[q][q] = aqq + t * apq;
        A[p][q] = 0;
        A[q][p] = 0;

        for (let r = 0; r < 5; r++) {
          if (r !== p && r !== q) {
            const arp = A[r][p];
            const arq = A[r][q];
            A[r][p] = c * arp - s * arq;
            A[p][r] = A[r][p];
            A[r][q] = s * arp + c * arq;
            A[q][r] = A[r][q];
          }
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
    if (maxOff < 1e-14) break;
  }

  const values = [0, 1, 2, 3, 4].map((i) => A[i][i]);
  const cols = [0, 1, 2, 3, 4].map((j) => [0, 1, 2, 3, 4].map((i) => V[i][j]));
  return { values, cols };
}

// Decompose M in SO(5) into two orthogonal 2D plane rotations:
// M = exp(alpha1 * B1) * exp(alpha2 * B2)
// where each plane has orthonormal basis (p, q) and B = q p^T - p q^T.
function decomposeSO5(M) {
  // Symmetric part H = (M + M^T)/2 has eigenvalues: 1 (x1), cos(a1) (x2), cos(a2) (x2)
  const MT = matTranspose(M);
  const H = Array.from({ length: 5 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => 0.5 * (M[i][j] + MT[i][j]))
  );

  const { values, cols } = jacobiSymmetric5(H);
  // Sort eigenvalues descending: index 0 is ~1 (fixed axis), indices (1,2) and (3,4) are the two 2D planes
  const order = [0, 1, 2, 3, 4].sort((a, b) => values[b] - values[a]);

  const planes = [];
  for (const [idxA, idxB] of [
    [order[1], order[2]],
    [order[3], order[4]],
  ]) {
    const p = normalize(cols[idxA]);
    // Re-orthogonalize q against p
    let q = sub(cols[idxB], scale(p, dot(cols[idxB], p)));
    q = normalize(q);

    // Measure exact rotation angle in the (p, q) plane: M p = cos(a) p + sin(a) q
    const Mp = matVec(M, p);
    const cosA = dot(p, Mp);
    let sinA = dot(q, Mp);
    let qOriented = q;
    if (sinA < 0) {
      sinA = -sinA;
      qOriented = scale(q, -1);
    }
    const alpha = Math.atan2(sinA, cosA);
    planes.push({ p, q: qOriented, alpha });
  }

  // Order planes so the first plane has larger coupling into dimension 4 (index 3)
  // and the second into dimension 5 (index 4), making theta4 / theta5 feel intuitive.
  const score0 = planes[0].p[3] ** 2 + planes[0].q[3] ** 2;
  const score1 = planes[1].p[3] ** 2 + planes[1].q[3] ** 2;
  if (score1 > score0) {
    [planes[0], planes[1]] = [planes[1], planes[0]];
  }

  return planes;
}

// Compute exp(angle * (q p^T - p q^T)) in R^5 via exact Rodrigues formula
function planeRotation5(p, q, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const omc = 1 - c;
  const R = matIdentity(5);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      // B_ij = q_i p_j - p_i q_j
      // (B^2)_ij = -(p_i p_j + q_i q_j)
      const bij = q[i] * p[j] - p[i] * q[j];
      const b2ij = -(p[i] * p[j] + q[i] * q[j]);
      R[i][j] += s * bij + omc * b2ij;
    }
  }
  return R;
}

export const M_PENROSE = buildPenroseFrame();
const PLANES = decomposeSO5(M_PENROSE);

/**
 * Evaluate the continuous SO(5) frame M(theta4, theta5).
 * @param {number} theta4 - 0 (cube) to 1 (Penrose); may also go outside [0, 1]
 * @param {number} theta5 - 0 (cube) to 1 (Penrose); may also go outside [0, 1]
 * @returns {number[][]} 5x5 orthonormal matrix in SO(5)
 */
export function getSO5Frame(theta4, theta5) {
  const R1 = planeRotation5(PLANES[0].p, PLANES[0].q, theta4 * PLANES[0].alpha);
  const R2 = planeRotation5(PLANES[1].p, PLANES[1].q, theta5 * PLANES[1].alpha);
  return matMul(R1, R2);
}

/**
 * Apply an extra 3D rotation R3 (3x3) to the visible 3D subspace (rows 0, 1, 2) of a 5x5 frame.
 */
export function applyVisible3DRotation(M5, R3) {
  const out = M5.map((r) => r.slice());
  for (let i = 0; i < 3; i++) {
    for (let c = 0; c < 5; c++) {
      out[i][c] = R3[i][0] * M5[0][c] + R3[i][1] * M5[1][c] + R3[i][2] * M5[2][c];
    }
  }
  return out;
}

/**
 * Extract the 5 projected basis vectors e_k (columns of M5) split into
 * 3D shadow (x, y, z) and 2D perpendicular components (u, v).
 */
export function getProjectedBasis(M5) {
  const basis = [];
  for (let k = 0; k < 5; k++) {
    const p3 = [M5[0][k], M5[1][k], M5[2][k]];
    const p2 = [M5[0][k], M5[1][k]];
    const perp = [M5[3][k], M5[4][k]];
    basis.push({
      index: k,
      p3,
      p2,
      perp,
      len3: norm(p3),
      len2: norm(p2),
      lenPerp: norm(perp),
    });
  }
  return basis;
}

export const BASIS_COLORS = [
  '#5eead4', // e1: teal
  '#60a5fa', // e2: sky blue
  '#c084fc', // e3: violet
  '#fbbf24', // e4: amber (ghost axis 1)
  '#fb7185', // e5: rose  (ghost axis 2)
];

export const BASIS_LABELS = ['e₁', 'e₂', 'e₃', 'e₄', 'e₅'];
