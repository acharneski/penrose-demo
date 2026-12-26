# Phenomena Catalog — Penrose via Dimensional Projection

This field guide catalogs six empirically verified phenomena (`P1`–`P6`) across the dimensional ladder from `2D → 1D` Sturmian words to `5D → 2D` Penrose quasicrystals and inverse diffraction recovery.

---

## P1 — Golden-Slope 1D Aperiodic Fibonacci Word

- **Recipe:** `R1-golden-1d-fibonacci` — [Open live in simulator](../../index.html?preset=ladder#st=0&m=0.618&s1d=0.69)
- **Visual signature:** The tilted amber strip catches `24` square-lattice nodes whose teal drop-lines partition the 1D bar into non-repeating Long (`L`) and Short (`S`) segments.
- **CLI measurements:** `acceptedCount = 24`, `lengthRatio = 1.6181` (vs. `2.0000` periodic repeat at rational slope `m = 0.5`).
- **Why it happens:** Because `1/φ` is irrational, the strip never revisits the same perpendicular offset mod 1, preventing periodicity while preserving strict two-length order.

---

## P2 — Ordinary 3D Cube with Zero-Length Ghost Axes

- **Recipe:** `R2-ordinary-cube-ghosts` — [Open live in simulator](../../index.html?preset=cube#st=1&t4=0&t5=0&slab=0.55)
- **Visual signature:** The 3D viewport shows a standard cubic grid, `e₄` and `e₅` bars read `ghost` (`0%`), and the 2D slab slice is a periodic square lattice.
- **CLI measurements:** `ghostE4Len3D = 0`, `ghostE5Len3D = 0`, `accepted2D = 33`, `anglePeakCount = 2`.
- **Why it happens:** At `(θ₄, θ₅) = (0, 0)`, the rotation matrix is `I₅`, so `e₄` and `e₅` lie purely inside the hidden perpendicular space `E⊥`.

---

## P3 — Continuous `SO(5)` Emergence of Ghost Axes

- **Recipe:** `R3-so5-partial-inclination` — [Open live in simulator](../../index.html?preset=rotations&autoplay=1#st=2&t4=0.65&t5=0.25&slab=0.55&win=1.05)
- **Visual signature:** Amber `e₄` and rose `e₅` vectors grow smoothly out of the origin in 3D while the 9 ringed landmarks glide continuously across all three viewports.
- **CLI measurements:** `orthoErr = 4.44e-16`, `ghostE4Len3D = 0.3995`, `ghostE5Len3D = 0.3856`, `accepted2D = 115`.
- **Why it happens:** The engine composes two orthogonal rank-2 plane rotations in `SO(5)`, preserving exact orthonormality (`MᵀM = I₅`) at every intermediate angle.

---

## P4 — Exact P3 Penrose 5-Fold Quasicrystal

- **Recipe:** `R4-exact-p3-penrose` — [Open live in simulator](../../index.html?preset=penrose#st=3&t4=1&t5=1&p3=1)
- **Visual signature:** All five basis vectors unfold into a symmetric 5-star; teal thick (`72°`) and amber thin (`36°`) rhombi tile the plane without gaps or overlap.
- **CLI measurements:** `ghostE4Len3D = ghostE5Len3D = 0.7746 = √(3/5)`, `thickRhombi = 123`, `thinRhombi = 80` (`ratio = 1.5375 ≈ φ`), `braggClarity = 1.000`, `anglePeakCount = 10` (5 edge directions + 5 diagonal directions).
- **Why it happens:** At `M_Penrose`, the 5D hypercube projects symmetrically onto the 2D physical plane, realizing fivefold rotational order forbidden to 2D/3D periodic crystals.

---

## P5 — Algebraic `ℚ(√5)` Galois Mirror

- **Recipe:** `R5-galois-sqrt5-mirror` — [Open live in simulator](../../index.html?preset=galois#st=4&t4=1&t5=1&wmode=galois)
- **Visual signature:** Hovering any vertex in the 2D tiling highlights its `(x∥, x⊥)` pair inside the narrow shaded Galois-conjugate band in the inset plot.
- **CLI measurements:** `maxGaloisResidual = 8.88e-16`, `maxConjBand = 1.0233` across all `235` vertices.
- **Why it happens:** Swapping `+√5 → -√5` in `x_raw = a + b√5` is algebraically identical to projecting `n ∈ ℤ⁵` onto `E⊥`; boundedness of the Galois conjugate *is* the acceptance window.

---

## P6 — Hidden-Lattice Recovery Under Noise & Dropout

- **Recipe:** `R6-noisy-diffraction-recovery` — [Open live in simulator](../../index.html?preset=recovery#st=5&t4=1&t5=1&wmode=spectrum&veil=1&deg=noisy&quant=0.22&noise=0.14)
- **Visual signature:** With the 3D lattice veiled and the 2D points quantized, jittered, and thinned by 30% dropout, the reciprocal-space heatmap still lights up with crisp 10-fold Bragg spots.
- **CLI measurements:** `observedPoints = 152`, `braggClarity = 0.5637` (dropping to `0.2552` at `σ = 0.40`).
- **Why it happens:** Fourier diffraction integrates coherent phase across all surviving points, rejecting random local jitter until `σ` approaches the inter-vertex spacing.
