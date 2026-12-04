// Exact algebraic representation in Q(sqrt(5)) / Z[phi] for Z^5 Penrose projections.
//
// In the Penrose plane:
//   cos(2*pi*k/5) for k = 0,1,2,3,4 are:
//     1, (sqrt(5)-1)/4, (-sqrt(5)-1)/4, (-sqrt(5)-1)/4, (sqrt(5)-1)/4
// Therefore, up to the common scale factor sqrt(2/5):
//   x_phys(n) = a + b*sqrt(5)
// And its Galois conjugate (sqrt(5) -> -sqrt(5)) is:
//   x_conj(n) = a - b*sqrt(5)
// which equals the exact x-coordinate in the perpendicular internal space E_perp!

const SQRT5 = Math.sqrt(5);
const SCALE = Math.sqrt(2 / 5);

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

function formatQuarter(num) {
  if (num === 0) return '0';
  const g = gcd(num, 4);
  const p = num / g;
  const q = 4 / g;
  return q === 1 ? `${p}` : `${p}/${q}`;
}

export function formatQSqrt5(aNum4, bNum4) {
  // Represents (aNum4 / 4) + (bNum4 / 4) * sqrt(5)
  if (aNum4 === 0 && bNum4 === 0) return '0';
  const parts = [];
  if (aNum4 !== 0) {
    parts.push(formatQuarter(aNum4));
  }
  if (bNum4 !== 0) {
    const sign = bNum4 < 0 ? (parts.length ? ' − ' : '−') : (parts.length ? ' + ' : '');
    const absB = Math.abs(bNum4);
    const coeff = absB === 4 ? '' : `${formatQuarter(absB)}`;
    parts.push(`${sign}${coeff}√5`);
  }
  return parts.join('');
}

/**
 * Given n in Z^5, compute exact Q(sqrt(5)) physical & Galois-conjugate x-coordinates,
 * plus exact Z[phi] decomposition (p + q*phi) where phi = (1 + sqrt(5))/2.
 */
export function computeAlgebraicCoords(n) {
  const [n0, n1, n2, n3, n4] = n;
  // x_raw = (4*n0 - n1 - n2 - n3 - n4)/4 + ((n1 + n4) - (n2 + n3))/4 * sqrt(5)
  const aNum4 = 4 * n0 - (n1 + n2 + n3 + n4);
  const bNum4 = (n1 + n4) - (n2 + n3);

  const a = aNum4 / 4;
  const b = bNum4 / 4;

  const xRawPhys = a + b * SQRT5;
  const xRawConj = a - b * SQRT5;

  // Scaled by sqrt(2/5) to match the orthonormal M_PENROSE coordinates
  const xPhys = SCALE * xRawPhys;
  const xConj = SCALE * xRawConj;

  // Also express 2 * x_raw in Z[phi] if desired: a + b*sqrt(5) = (a - b) + (2b)*phi
  const pPhiNum4 = aNum4 - bNum4;
  const qPhiNum4 = 2 * bNum4;

  return {
    n,
    aNum4,
    bNum4,
    a,
    b,
    xRawPhys,
    xRawConj,
    xPhys,
    xConj,
    pPhi: pPhiNum4 / 4,
    qPhi: qPhiNum4 / 4,
    physLabel: formatQSqrt5(aNum4, bNum4),
    conjLabel: formatQSqrt5(aNum4, -bNum4),
    normQ: a * a - 5 * b * b, // Algebraic field norm N(a + b*sqrt(5)) = a^2 - 5b^2
  };
}
