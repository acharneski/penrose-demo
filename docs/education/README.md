# Penrose via Dimensional Projection — Educational Exploration

Welcome to the **Penrose via Dimensional Projection** educational exploration. Follow the five-step path from a 1D golden-slope strip through continuous `SO(5)` hypercube rotations, exact P3 Penrose rhombi, the `ℚ(√5)` Galois mirror, and reciprocal-space diffraction recovery.

## Reading & Exploration Path

| Step | Document | What You'll Learn |
| :---: | :--- | :--- |
| **1** | [01-background.md](01-background.md) | Intuition for cut-and-project, `SO(5)` ghost axes, Galois conjugation, visual vocabulary, and control panel decoder. |
| **2** | [02-cli-and-discovery.md](02-cli-and-discovery.md) | Pure Node.js CLI (`tools/cli.mjs`), Stage 5 noise decay sweep, and the 6 verified recipes ([recipes.json](recipes.json)). |
| **3** | [03-phenomena-catalog.md](03-phenomena-catalog.md) | Field guide to phenomena `P1`–`P6` with exact CLI metrics and clickable live URLs. |
| **4** | [04-ui-experiments.md](04-ui-experiments.md) | Five hands-on **Predict → Observe → Explain → Go Further** browser labs. |
| **5** | [05-series-plan.md](05-series-plan.md) | Five-episode narrated walkthrough series and Playwright harness commands. |

*(For the formal mathematical specification, see [../algorithm-and-math.md](../algorithm-and-math.md).)*

---

## Headless CLI Quickstart

Run from `experiments/penrose-demo/`:

```bash
# Verify SO(5) orthonormality, golden ratio, Galois identity, P3 rhombi, and all 6 recipes
node tools/cli.mjs verify --recipes docs/education/recipes.json

# Evaluate exact P3 Penrose tiling metrics
node tools/cli.mjs run --stage 3 --theta4 1 --theta5 1 --p3

# Sweep observation noise amplitude on Stage 5
node tools/cli.mjs sweep --stage 5 --p3 --degrade noisy --param noiseAmp --values 0,0.08,0.14,0.25,0.40 --format csv
```

---

## Narrated Video & Walkthrough Series

Open the multi-episode hub at [../../demo/series/index.html](../../demo/series/index.html):

| Episode | Title & Walkthrough Report | Core Phenomena | Live Launch |
| :---: | :--- | :--- | :---: |
| **1** | [Cut-and-Project Warmup](../../demo/series/01-cut-and-project-warmup/index.html) | Golden `1/φ` Fibonacci word (`L/S = 1.618`) vs. rational `1/2` | [R1](../../index.html?preset=ladder#st=0&m=0.618&s1d=0.69) |
| **2** | [Ordinary Cube & Slab](../../demo/series/02-ordinary-cube-and-slab/index.html) | 3D cubic lattice with zero-length `e₄, e₅` ghost axes | [R2](../../index.html?preset=cube#st=1&t4=0&t5=0&slab=0.55) |
| **3** | [Impossible Rotations to Penrose](../../demo/series/03-impossible-rotations-to-penrose/index.html) | Continuous `SO(5)` emergence and exact P3 Penrose rhombi (`123` thick / `80` thin) | [R4](../../index.html?preset=penrose#st=3&t4=1&t5=1&p3=1) |
| **4** | [The Algebraic `√5` Mirror](../../demo/series/04-algebraic-sqrt5-mirror/index.html) | Exact `ℚ(√5)` Galois conjugation (`residual = 8.9e-16`) | [R5](../../index.html?preset=galois#st=4&t4=1&t5=1&wmode=galois) |
| **5** | [Hidden Lattice Recovery](../../demo/series/05-hidden-lattice-recovery/index.html) | 10-fold Bragg diffraction survival (`56.4%` clarity) under noise & dropout | [R6](../../index.html?preset=recovery#st=5&t4=1&t5=1&wmode=spectrum&veil=1&deg=noisy&quant=0.22&noise=0.14) |
