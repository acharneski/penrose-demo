# Hands-On UI Experiments — Penrose via Dimensional Projection

Each lab below follows **Predict → Observe → Explain → Go Further** and opens directly to a verified configuration in the app.

---

## Experiment 1: Rational vs. Golden Slopes in 1D

- **Launch:** [Open Stage 0 (`m = 0.6180`, `s1d = 0.69`)](../../index.html?preset=ladder#st=0&m=0.618&s1d=0.69)
- **Predict:** How will the bottom `L`/`S` tile word change when switching from golden slope `1/φ` to rational slope `1/2`?
- **Observe:** Open **Settings (`S`) → Projection** and toggle between **`Golden 1/φ`** (`L/S = 1.618`) and **`Rational 1/2`** (`L/S = 2.000`, repeating pattern).
- **Explain:** Rational slopes hit equivalent lattice offsets periodically; irrational slopes never repeat, generating the aperiodic Fibonacci word.
- **Go Further:** Sweep `Strip half-width` down to `0.25` and up to `1.05` to see third-length defects appear outside the canonical width.

---

## Experiment 2: Ordinary 3D Tilt vs. Impossible `SO(5)` Rotations

- **Launch:** [Open Stage 1 Ordinary Cube](../../index.html?preset=cube#st=1&t4=0&t5=0&slab=0.55)
- **Predict:** Can `Tilt X` and `Tilt Y` ever make the `e₄` or `e₅` ghost bars grow above `0%`?
- **Observe:** Scrub `Tilt X` and `Tilt Y` — `e₄` and `e₅` stay `ghost`. Then launch [Stage 2 Partial `SO(5)` Tilt](../../index.html?preset=rotations&autoplay=1#st=2&t4=0.65&t5=0.25&slab=0.55&win=1.05) and watch `e₄` and `e₅` grow into 3D.
- **Explain:** Ordinary 3D rotations act only on rows `0..2`, whereas `θ₄` and `θ₅` rotate through `SO(5)` planes coupling visible space to hidden dimensions.
- **Go Further:** Drag the 3D canvas while gliding to confirm the 9 ringed landmarks move smoothly without discontinuities.

---

## Experiment 3: Gliding into Exact P3 Penrose Order

- **Launch:** [Open Stage 3 Exact P3 Penrose](../../index.html?preset=penrose#st=3&t4=1&t5=1&p3=1)
- **Predict:** What happens to the 2D tiles if you turn off `Exact P3 Penrose dual tiles` and adjust `Slab thickness τ`?
- **Observe:** Press **Space** to glide between Cube `(0, 0)` and Penrose `(1, 1)`. In **Settings → Visuals**, toggle **`Exact P3 Penrose dual tiles`** off to compare the raw BFS cut-and-project slice against the exact `123` thick + `80` thin de Bruijn rhombi.
- **Explain:** At `(1, 1)`, all five `ℤ⁵` basis vectors project at `72°` spacing with equal length `√(2/5)` in 2D and `√(3/5)` in 3D.
- **Go Further:** Adjust `Window radius w` in BFS mode to watch vertices enter and exit the circular `E⊥` acceptance disk.

---

## Experiment 4: Teleporting Across the `√5` Mirror

- **Launch:** [Open Stage 4 Galois Mirror](../../index.html?preset=galois#st=4&t4=1&t5=1&wmode=galois)
- **Predict:** For a vertex far from the origin in physical space (`|x∥| > 3`), how large can its Galois conjugate `x⊥ = a - b√5` be?
- **Observe:** Open **Settings → Analysis** and hover across outer-rim vertices in the 2D tiling. Every cyan highlight stays inside `|x⊥| ≤ 1.023` in the inset plot.
- **Explain:** Accepted Penrose vertices satisfy near-cancellation between `a` and `b√5`, which is the exact algebraic expression of the `E⊥` acceptance window.
- **Go Further:** Hover rows in the `ℚ(√5)` sample table to inspect the exact field norm `a² - 5b²`.

---

## Experiment 5: Erasing and Recovering Hidden 5D Order

- **Launch:** [Open Stage 5 Noisy Recovery](../../index.html?preset=recovery#st=5&t4=1&t5=1&wmode=spectrum&veil=1&deg=noisy&quant=0.22&noise=0.14)
- **Predict:** At what noise level `σ` do the 10-fold Bragg spots disappear into the background?
- **Observe:** In **Settings → Analysis**, sweep **`Noise jitter σ`** from `0.00` (`100%` Bragg clarity) through `0.14` (`56.4%`) up to `0.40` (`25.5%`), then click **`Reveal Hidden Lattice`**.
- **Explain:** Long-range quasiperiodic phase coherence survives substantial quantization, jitter, and 30% dropout in reciprocal space long after local tiles look disordered.
- **Go Further:** Click **`New Secret Angle`** and diagnose whether the veiled lattice is 4-fold cubic or 5-fold Penrose purely from `S(k)` before lifting the veil.
