# Penrose via Dimensional Projection

> *Penrose isn't disorder. It's a cube viewed from somewhere you can't look.*

An interactive, six-stage exploration of how an ordinary 3D cubic lattice reveals itself as the shadow of a 5D hypercubic grid — and how rotating that grid along two hidden directions turns a familiar periodic slice into an exact **P3 Penrose tiling**.

---

## The Short Version

Penrose tilings are famous for looking impossible: they cover the flat plane cleanly with just two diamond shapes (thick and thin rhombi), display crisp fivefold symmetry, and yet **never repeat**. At first glance they seem to rely on mysterious matching rules or hidden randomness.

This lab tells a simpler, geometric story. Instead of asking you to "imagine five dimensions" up front, it begins with an ordinary 3D cubic lattice sliced by a glowing plane. Then it unlocks **two extra angle sliders** (`θ₄` and `θ₅`). As you turn them, the cube shifts in ways that no rigid 3D rotation could ever produce — because you are tilting a 5D lattice (`ℤ⁵`) so that its two previously invisible axes rotate into view. When those two angles reach `(1, 1)`, all five axes fan out into a symmetric five-pointed star, and the flat 2D slice becomes an exact Penrose tiling.

Nothing random happened. The aperiodic tiling was ordinary hypercubic adjacency all along, seen at an irrational angle.

---

## Brief Background

In ordinary 2D and 3D space, repeating crystal lattices can have 2-, 3-, 4-, or 6-fold rotational symmetry, never 5-fold — a classic result known as the crystallographic restriction theorem. In the 1970s, Roger Penrose discovered aperiodic tile sets with local fivefold symmetry, and in 1981 N. G. de Bruijn showed that these tilings arise naturally by **cut-and-project**: take a completely regular 5D cubic lattice (`ℤ⁵`), keep only the points whose perpendicular shadow falls inside a bounded acceptance window, and project the survivors onto a 2D plane.

Soon after, physical **quasicrystals** were discovered in aluminum–manganese alloys — materials with sharp fivefold diffraction peaks that behave like real-world shadows of higher-dimensional periodic order.

---

## The Six-Stage Walkthrough & Interface

The workspace pairs a **3D lattice shadow** (drag to orbit, scroll to zoom), a **2D projected slice** (hover or click vertices), and an inset showing **perpendicular space (`E⊥`)** or the **diffraction spectrum**. A top stepper guides you through six chapters:

### Stage 0 — Line & Grid (`1D ← 2D`)
A warm-up in two dimensions before going higher. A thin strip cuts through an ordinary 2D square grid (`ℤ²`) and drops the selected points onto a 1D line.
- At a **rational slope** (such as `1/2`), the spacing along the line repeats periodically.
- At the **golden slope** `1/φ ≈ 0.6180…`, the strip produces the aperiodic Fibonacci sequence of Long and Short intervals — ordered, deterministic, and non-repeating.

### Stage 1 — Ordinary Cube (`2D ← 3D`)
Start on completely familiar ground: a 3D cubic lattice (`ℤ³`) intersected by a glowing cutting slab. Points inside the slab highlight in gold and project onto the 2D plane. Ordinary **Tilt X / Tilt Y** sliders and slab thickness controls show how 3D periodic structure produces regular 2D patterns.

### Stage 2 — Impossible Rotations (`3D ← 4D, 5D`)
The cubic lattice was always a 3D shadow of `ℤ⁵` viewed where its fourth and fifth basis vectors (`e₄`, `e₅`) had zero visible length — drawn here as **ghost axes**. Unlocking **Rotate into Dim 4 (`θ₄`)** and **Rotate into Dim 5 (`θ₅`)** smoothly rotates the 5D frame through `SO(5)`. Persistent colored landmark vertices stay continuously identifiable as their hidden coordinates rotate into view, showing that the lattice is never replaced or distorted — only turned.

### Stage 3 — Penrose Emerges (`2D ← 5D`)
Glide `(θ₄, θ₅)` to `(1, 1)` (or click **Glide to Penrose**). All five basis vectors `e₁…e₅` project into a symmetric five-pointed star, and flattening the selected 2-faces of `ℤ⁵` produces an exact **P3 Penrose tiling** of thick (72°) and thin (36°) rhombi. The inset panel shows the decagonal acceptance window in perpendicular space `E⊥`, where adjusting the **Window radius** adds or trims tiles cleanly.

### Stage 4 — The √5 Mirror (`ℚ(√5)`)
Hover or click any vertex in the Penrose tiling to inspect its algebraic anatomy. Each `ℤ⁵` lattice index projects to an exact number `a + b√5` in the physical plane, and flipping the sign of `√5` (**Galois conjugation**, `a + b√5 ↦ a − b√5`) lands the vertex at its exact coordinate inside the hidden perpendicular window `E⊥`. The inspector displays the `ℤ⁵` index, physical coordinate, conjugate coordinate, and field norm `a² − 5b²` side by side.

### Stage 5 — Hide Orientation (Inverse Problem)
The epilogue flips the question around: if you only see a 2D point cloud and the 3D parent lattice is veiled, can you still tell that a regular higher-dimensional grid is hiding behind it? Choose a **New Secret Angle**, then progressively degrade the 2D observation:
1. **Exact 2D Projection**
2. **Tight Windowed Cut**
3. **Quantized Grid** (tunable step `Δ`)
4. **Noisy + Partial Dropout** (tunable jitter `σ`)

Watch the live **2D diffraction spectrum `S(k)`** and **pair-vector angular histogram** to see when sharp Bragg peaks still betray hidden integer regularity, and when degradation erases recoverability. Click **Reveal Hidden Lattice** to lift the veil.

### Extra Controls & Demo Series
- **Visual Layers** let you toggle the glowing cutting slab, 2D rhombi, basis & ghost axes, persistent landmarks, and exact P3 Penrose dual tiles.
- **Unlock all controls (Free Explore)** at the bottom of the dock opens every slider and layer simultaneously at any stage.
- A five-episode narrated walkthrough is also available in [`demo/series/index.html`](demo/series/index.html).

---

## Why It Is Interesting

1. **Fivefold symmetry stops feeling mysterious.** Seeing `e₁…e₅` unfold from a 3D cube plus two ghost axes into a 5-pointed star makes fivefold symmetry feel as natural as looking at a cube from a corner.
2. **Perceptual continuity beats static diagrams.** Persistent colored landmarks and a continuous `SO(5)` path let your eyes track the *same* points from an ordinary cubic grid all the way into a Penrose tiling.
3. **Geometry and algebra become two views of one object.** The `ℚ(√5)` mirror turns an abstract number-theoretic operation — swapping `√5` for `−√5` — into a visible jump between physical space and the hidden acceptance window.
4. **It connects to experimental physics.** The Stage 5 diffraction sandbox shows why quasicrystals produce sharp, discrete Bragg spots despite having no repeating unit cell — and how noise or quantization gradually washes that signature out.

---

## Who Might Find It Useful

- **Mathematically curious readers** who have seen Penrose tilings and want a tactile, visual explanation of *why* they work.
- **Students and educators** in linear algebra, geometry, algebraic number theory (`ℚ(√5)`), or crystallography looking for an interactive bridge between lattices, projections, and diffraction.
- **Visualization and generative-design enthusiasts** interested in how higher-dimensional projections create intricate, non-repeating structure from simple rules.
