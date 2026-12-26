# Headless CLI & Empirical Discovery — Penrose via Dimensional Projection

This guide documents `tools/cli.mjs`, a pure Node.js headless runner for the **Penrose via Dimensional Projection** math core (`src/math/cutProject.js`, `src/math/so5.js`, `src/math/algebra.js`, `src/math/recovery.js`).

---

## 1. Quickstart Commands

Run from `experiments/penrose-demo/`:

```bash
# Verify SO(5) orthonormality, golden ratio, Galois conjugation, P3 rhombi, and all 6 recipes
node tools/cli.mjs verify --recipes docs/education/recipes.json

# Evaluate exact P3 Penrose tiling metrics at (theta4, theta5) = (1, 1)
node tools/cli.mjs run --stage 3 --theta4 1 --theta5 1 --p3

# Sweep Stage 5 observation noise amplitude to track Bragg diffraction decay
node tools/cli.mjs sweep --stage 5 --p3 --degrade noisy --param noiseAmp --values 0,0.08,0.14,0.25,0.40 --format csv

# Probe all dimensional ladder regimes with live launch URLs
node tools/cli.mjs discover
```

---

## 2. Subcommands & Flag Reference

| Subcommand | Purpose | Key Options |
| :--- | :--- | :--- |
| `run` | Evaluate a Stage `0` (1D) or Stage `1`–`5` (5D) cut-and-project configuration | `--stage`, `--config`, `--slope1D`, `--strip1D`, `--theta4`, `--theta5`, `--slab`, `--window`, `--p3`, `--degrade`, `--quant`, `--noise` |
| `sweep` | Sweep a scalar parameter across a comma-separated value list | `--param <name>`, `--values v1,v2,...`, `--format json\|csv` |
| `discover` | Probe 8 curated regimes across all 6 stages with envelopes and share URLs | `--out`, `--format` |
| `verify` | Check 1D `L/S = phi`, `SO(5)` orthonormality, P3 rhombi, `Q(sqrt(5))` Galois identity, and `--recipes` | `--recipes docs/education/recipes.json`, `--quiet` |

---

## 3. Empirical Parameter-Space Findings

### Stage 5 Bragg Diffraction Decay Under Observation Noise

With `stage = 5`, `usePenroseRhombi = true`, `degradeMode = noisy`, `quantStep = 0.22`, and 30% dropout (`152` surviving vertices out of `235`), sweeping `noiseAmp` from `0` to `0.40` quantifies how 10-fold Bragg peaks erode:

| `noiseAmp` (`σ`) | Observed Points | `braggClarity` | `anglePeakCount` | Regime |
| :---: | :---: | :---: | :---: | :--- |
| `0.00` | `152` | `1.0000` | `3` | Quantized grid dominates nearest-neighbor angles; sharp Bragg peaks survive |
| `0.08` | `152` | `0.8628` | `14` | Mild jitter breaks grid aliasing while preserving crisp 10-fold diffraction |
| `0.14` | `152` | `0.5637` | `15` | Default noisy regime: 56.4% Bragg clarity still reveals hidden 5D order |
| `0.25` | `152` | `0.4360` | `12` | High-order Bragg rings fade into diffuse background |
| `0.40` | `152` | `0.2552` | `11` | Strong jitter washes out long-range quasiperiodic coherence |

---

## 4. Confirmed Recipes (`recipes.json`)

All six recipes in [recipes.json](recipes.json) are verified via `node tools/cli.mjs verify --recipes docs/education/recipes.json`:

| Recipe | Stage & Regime | Measured Signature | Live Launch |
| :--- | :--- | :--- | :--- |
| **R1** 1D Golden Fibonacci | Stage 0 · Aperiodic Sturmian | `24` points, `L/S = 1.6181` | [Launch R1](../../index.html?preset=ladder#st=0&m=0.618&s1d=0.69) |
| **R2** Ordinary 3D Cube | Stage 1 · Periodic Cubic | `e4 = e5 = 0`, `33` vertices, `2` angle peaks | [Launch R2](../../index.html?preset=cube#st=1&t4=0&t5=0&slab=0.55) |
| **R3** Partial `SO(5)` Tilt | Stage 2 · Ghost Axes Emerge | `e4 = 0.400`, `e5 = 0.386`, `115` vertices | [Launch R3](../../index.html?preset=rotations&autoplay=1#st=2&t4=0.65&t5=0.25&slab=0.55&win=1.05) |
| **R4** Exact P3 Penrose | Stage 3 · 5-Fold Quasicrystal | `123` thick + `80` thin (`1.538`), `10` peaks | [Launch R4](../../index.html?preset=penrose#st=3&t4=1&t5=1&p3=1) |
| **R5** Galois `√5` Mirror | Stage 4 · Algebraic Window | `residual = 8.9e-16`, `abs(x⊥) <= 1.023` | [Launch R5](../../index.html?preset=galois#st=4&t4=1&t5=1&wmode=galois) |
| **R6** Noisy Recovery | Stage 5 · Inverse Diffraction | `152` observed pts, `56.4%` Bragg clarity | [Launch R6](../../index.html?preset=recovery#st=5&t4=1&t5=1&wmode=spectrum&veil=1&deg=noisy&quant=0.22&noise=0.14) |
