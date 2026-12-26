# Video & Walkthrough Series Plan — Penrose via Dimensional Projection

This five-episode Playwright curriculum covers the full dimensional ladder in `e2e/demos/`, compiled to [../../demo/series/index.html](../../demo/series/index.html) with live configuration snapshots, parameter pills, and narration transcripts.

---

## Episode Map

| Episode | Spec & Walkthrough Report | Focus & Recipes | Linked Lab |
| :---: | :--- | :--- | :---: |
| **1** | [Cut-and-Project Warmup (1D ← 2D)](../../demo/series/01-cut-and-project-warmup/index.html) (`01-cut-and-project-warmup.spec.ts`) | `R1` Golden `1/φ` Fibonacci word vs. rational `1/2` periodic repeat | [Exp 1](04-ui-experiments.md#experiment-1-rational-vs-golden-slopes-in-1d) |
| **2** | [Ordinary Cube & Cutting Slab](../../demo/series/02-ordinary-cube-and-slab/index.html) (`02-ordinary-cube-and-slab.spec.ts`) | `R2` Stage 1 cube, 3D orbit, `Tilt X/Y`, slab thickness, and `0%` ghost axes | [Exp 2](04-ui-experiments.md#experiment-2-ordinary-3d-tilt-vs-impossible-so5-rotations) |
| **3** | [Impossible Rotations to Penrose](../../demo/series/03-impossible-rotations-to-penrose/index.html) (`03-impossible-rotations-to-penrose.spec.ts`) | `R3` `SO(5)` emergence of `e₄, e₅` and `R4` exact P3 Penrose rhombi | [Exp 3](04-ui-experiments.md#experiment-3-gliding-into-exact-p3-penrose-order) |
| **4** | [The Algebraic `√5` Mirror](../../demo/series/04-algebraic-sqrt5-mirror/index.html) (`04-algebraic-sqrt5-mirror.spec.ts`) | `R5` `ℚ(√5)` Galois conjugation and bounded `E⊥` acceptance band | [Exp 4](04-ui-experiments.md#experiment-4-teleporting-across-the-5-mirror) |
| **5** | [Hidden Lattice Recovery](../../demo/series/05-hidden-lattice-recovery/index.html) (`05-hidden-lattice-recovery.spec.ts`) | `R6` Veiled 3D view, quantization/noise/dropout, and 10-fold Bragg diffraction | [Exp 5](04-ui-experiments.md#experiment-5-erasing-and-recovering-hidden-5d-order) |

---

## Re-Running the Series

From `experiments/penrose-demo/e2e/`:

```bash
# Fast report upgrade (preserves existing video.mp4 files)
npm run demo:series:fast

# Full narrated video + WebVTT recording
npm run demo:series
```

Each episode uses `@cognotik/e2e-demo-kit` (`DemoReport` + `DemoNarrator` with `onSpeak` narration logging, `experimentHref: "../../../index.html"`, and `companionHref: "../../../../../companion/penrose-demo/index.html"`).
