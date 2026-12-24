# Background & Learning Guide — Penrose via Dimensional Projection

> **Core Idea:** *Penrose isn't disorder. It's a cube viewed from somewhere you can't look.*

This guide builds the intuition behind **Penrose via Dimensional Projection**, decodes every visual element and settings control in the live app, and walks you through five hands-on browser labs across all six chapters.

**Prerequisites:** Basic familiarity with 2D/3D coordinates and angles. Every specialized term (cut-and-project, quasicrystal, $SO(5)$, Galois conjugation, diffraction) is introduced inline and linked to the [Mathematical Glossary](../../../../glossary/index.html).

---

## 1. Intuition Before Formalism

### The Shadow of a Higher-Dimensional Crystal

Imagine holding a transparent wire cube in sunlight and watching its flat shadow on a tabletop. Even though the cube is completely regular and repeating, the shadow looks different depending on how you tilt the cube. Now imagine slicing the cube with a thin glowing glass sheet and keeping only the wire corners caught inside the sheet, then flattening those caught corners onto the table.

That two-step recipe — **select nearby points, then project them flat** — is called **cut-and-project** (see [Mathematical Glossary](../../../../glossary/index.html)).

- If you slice a 2D square grid with a 1D strip at a **rational slope** (like $1/2$), the flattened dots repeat periodically.
- If you tilt that same strip to an **irrational slope** (like the golden ratio inverse $1/\phi \approx 0.6180$), the flattened dots form a deterministic sequence of **Long** and **Short** gaps that **never repeats**.

### The Core Twist of This Lab

Most explanations of Penrose tilings start by handing you two mysterious diamond tiles and asking you to "imagine five dimensions." This lab flips the script:

1. You start with an **ordinary 3D cubic lattice** ($\mathbb{Z}^3$) sliced by a glowing slab.
2. You unlock **two extra rotation sliders**, $\theta_4$ and $\theta_5$, that rotate a 5D hypercubic lattice ($\mathbb{Z}^5$) through the rotation group $SO(5)$ (see [Mathematical Glossary](../../../../glossary/index.html)).
3. Because the ordinary cube was always the $(\theta_4, \theta_5) = (0, 0)$ shadow of $\mathbb{Z}^5$ — where the 4th and 5th axes ($e_4, e_5$) happened to point straight into the hidden directions — turning $\theta_4$ and $\theta_5$ makes $e_4$ and $e_5$ grow out of the origin like **ghost axes** coming into focus.
4. At $(\theta_4, \theta_5) = (1, 1)$, all five integer axes fan out into a symmetric five-pointed star, and the flat 2D slice becomes an exact **P3 Penrose tiling** of thick ($72^\circ$) and thin ($36^\circ$) rhombi.

Nothing random happened. Fivefold symmetry — which is forbidden for ordinary repeating 2D and 3D crystals by the crystallographic restriction theorem — becomes as natural as looking at a 5D cube from a symmetric corner.

### Gentle Math: Two Views of One Object

Every 5D lattice point $n = (n_0, n_1, n_2, n_3, n_4) \in \mathbb{Z}^5$ is rotated by an orthonormal $5 \times 5$ matrix $M(\theta_4, \theta_5) \in SO(5)$ into five coordinates:

$$
(x, y, z, u, v)^T = M(\theta_4, \theta_5)\,(n - \gamma).
$$

- **$(x, y) \in E_\parallel$** is the flat 2D physical plane where the tiling lives.
- **$z$** is the height above or below the glowing 3D cutting slab ($|z| \le \tau$).
- **$(u, v) \in E_\perp$** is the hidden 2D perpendicular (or **phason**) space. Only points whose perpendicular shadow lands inside a bounded acceptance window ($E_\perp$) survive into the slice.

At the Penrose orientation $(\theta_4, \theta_5) = (1, 1)$, the horizontal coordinate of every vertex is an exact number in the quadratic field $\mathbb{Q}(\sqrt{5})$:

$$
x_{\text{raw}}(n) = a + b\sqrt{5}, \qquad x_{\text{raw}}^\star(n) = a - b\sqrt{5}.
$$

Swapping $+\sqrt{5}$ for $-\sqrt{5}$ — an algebraic symmetry called **Galois conjugation** (see [Mathematical Glossary](../../../../glossary/index.html)) — teleports the vertex from its physical position in $E_\parallel$ to its exact hidden coordinate in $E_\perp$. For full derivations and exact code mappings, see [Algorithm & Math](../algorithm-and-math.md).

---

## 2. Visual Vocabulary ("What Am I Looking At?")

| Visual Element | Where It Appears | Meaning | What Changes to Watch For |
| :--- | :--- | :--- | :--- |
| **Tilted amber strip & teal drop-lines** | Stage 0 (`2D Square Lattice → 1D Sequence`) | The 1D cutting line, its perpendicular acceptance strip ($\pm s_{1\text{D}}$), and orthogonal projections of caught $\mathbb{Z}^2$ points | At rational slopes the bottom bar repeats; at golden slope $1/\phi$ it forms an aperiodic `L`/`S` Fibonacci word with $L/S \approx 1.618$ |
| **Glowing gold slab planes** | 3D viewport (Stages 1–5) | The cutting slab $\|z\| \le \tau$ slicing the 3D shadow $Q_3$ | Lattice points and edges caught inside turn bright gold; points outside stay muted slate-gray |
| **Five colored arrows & bottom-left bar legend** | 3D viewport (`e₁` teal, `e₂` blue, `e₃` violet, `e₄` amber, `e₅` rose) | The 3D shadows of the five $\mathbb{Z}^5$ basis vectors; percentages show visible 3D length | At $(\theta_4, \theta_5) = (0, 0)$, `e₄` and `e₅` read `ghost` (0% length); turning $\theta_4, \theta_5$ makes them grow into view |
| **Nine ringed landmark dots** | 3D, 2D, and $E_\perp$ viewports (`0`, `e₁…e₅`, `e₁+e₂`, `e₁+e₄`, `e₂+e₅`) | Fixed $\mathbb{Z}^5$ vertices permanently colored so you can track the *same* points continuously | Landmarks glide smoothly without jumping or vanishing as the cube deforms into Penrose |
| **2D tiles (blue quads vs. teal/amber rhombi)** | 2D viewport (Stages 1–4) | Projected 2-faces of $\mathbb{Z}^5$; in exact P3 mode, **teal** = thick $72^\circ$ rhombi, **amber** = thin $36^\circ$ rhombi | Bottom-left **2D basis shadows** rosette unfolds from 2–3 vectors into a symmetric 5-star |
| **Perpendicular inset (`E⊥`)** | Inset panel (Stages 1–3) | Internal phason coordinates $(u, v)$ inside the gold circular window (radius $w$) or decagonal P3 window | Points inside the window survive; hovered/clicked vertices highlight in bright cyan across all 3 viewports simultaneously |
| **Galois-conjugate plot** | Inset panel (Stage 4) | Scatter plot of $(x_\parallel, x_\perp) = (a+b\sqrt{5}, a-b\sqrt{5})$ with shaded conjugate acceptance band | Physical points spread horizontally while their conjugates stay trapped inside a narrow horizontal band |
| **2D diffraction $S(k)$ & pair-angle histogram** | Inset panel (Stage 5) | Reciprocal-space structure factor heatmap (`Bragg clarity %`) + $0^\circ\text{–}180^\circ$ pair-vector histogram (`peaks`) | Crisp 10-fold Bragg spots and 5 golden angular peaks betray hidden 5D order even when the 3D view is veiled |
| **HUD stage telemetry** | Top-right floating bar (`2D ← 3D · 1 · Ordinary Cube`) | Active dimensional step and chapter title | Updates as you step with `Prev` / `Next` or `←` / `→` |

---

## 3. Control Panel Decoder

Open the settings panel with the **⚙ Settings** button (or press `S` / `,`). Controls are organized into four tabs inside `.exp-settings-popup`:

### Tab 1: `Projection`

- **Dimensional Ladder**
  - **Stage stepper (`0`–`5`):** Jumps directly to any chapter (`0 Line & Grid`, `1 Ordinary Cube`, `2 Impossible Rotations`, `3 Penrose Emerges`, `4 The √5 Mirror`, `5 Hide Orientation`).
  - **`Unlock all controls (Free Explore)`:** Reveals every 3D, 5D, slab, window, and display control at once, regardless of the active chapter.
- **1D ← 2D Strip Controls** *(Stage 0)*
  - **`Line slope m` (`0`–`1.2`, default `0.6180`):** Tilts the 1D cutting line. Push to simple fractions (`0`, `0.5`, `1.0`) for periodic repeats; click **`Golden 1/φ`** for the Fibonacci quasicrystal or **`Rational 1/2`** for a periodic 2-step cycle.
  - **`Strip half-width` (`0.2`–`1.1`, default `0.69`):** Widens or narrows the amber selection strip. Too low drops points and leaves huge gaps; too high admits extra lattice points and introduces a third interval length.
- **Extra-Dimensional Inclination** *(Stage 2+, or Free Explore)*
  - **`Dim 4 (θ₄)` & `Dim 5 (θ₅)` (`0`–`1`, default `0` in Stage 1):** Smoothly rotate $\mathbb{Z}^5$ through $SO(5)$. At `(0, 0)` you see an ordinary 3D cube; moving $\theta_4$ pulls $e_4$ into 3D; moving $\theta_5$ pulls $e_5$ into 3D; at `(1, 1)` you reach the exact 5-fold Penrose frame.
  - **`Glide to Penrose` / `Back to Cube`:** Smoothly animates $(\theta_4, \theta_5)$ to `(1, 1)` or `(0, 0)` (also triggered by pressing `Space` in Stages 2–3).
- **Ordinary 3D Tilt** *(Stages 1–2, or Free Explore)*
  - **`Tilt X` & `Tilt Y` (`-90°` to `+90°`, default `0°`):** Rotates the visible 3D shadow relative to the fixed horizontal cutting slab — changing which lattice planes intersect the slab without touching the hidden 4th and 5th dimensions.
- **Cutting Slab (Selection)** *(Stages 1–3, or Free Explore)*
  - **`Slab thickness τ` (`0.15`–`1.6`, default `0.55`):** Sets the half-thickness of the glowing gold slab in 3D. Low values slice a sparse, thin cross-section; high values catch multiple stacked lattice layers at once.
- **Perpendicular Window $E_\perp$** *(Stages 2–3, or Free Explore)*
  - **`Window radius w` (`0.45`–`1.6`, default `1.05`):** Sets the circular acceptance radius in internal space $E_\perp$ for the 3D BFS shadow (and for the 2D slice whenever `Exact P3 Penrose dual tiles` is off). Low values thin out the 3D shadow; high values admit denser overlapping points.

### Tab 2: `Visuals`

- **Visual Layers**
  - **`Glowing cutting slab`:** Shows/hides the translucent gold slab planes and gold in-slab vertex highlighting in 3D.
  - **`Show 2D tiles / rhombi`:** Fills 2D projected faces (blue quads in general orientations; teal thick & amber thin rhombi in Penrose mode).
  - **`Basis & ghost axes (e₁…e₅)`:** Shows/hides the 5 colored 3D basis arrows and bottom-left percentage bars.
  - **`Persistent colored landmarks`:** Shows/hides the 9 permanently colored reference vertices across 3D, 2D, and $E_\perp$.
  - **`Exact P3 Penrose dual tiles`:** Switches the 2D canvas and $E_\perp$ inset between the general BFS slice and the exact de Bruijn pentagrid P3 tiling.
- **Color Theme & 3D Camera**
  - Choose a light/dark site theme or click **`⌖ Reset 3D Camera View`** to restore the default orbit angle.

### Tab 3: `Analysis`

- **`ℚ(√5) Algebraic Mirror`** *(Stage 4)*
  - Live readout for the hovered or clicked vertex: `ℤ⁵ index n`, `Physical x∥` ($a + b\sqrt{5}$), `Conjugate x⊥` ($a - b\sqrt{5}$), `Field norm` ($a^2 - 5b^2$), plus an interactive 7-row sample table (hover/click rows to highlight vertices in all canvases).
- **`Observation Degradation`** *(Stage 5)*
  - **`Mode`:** Progressively degrades the observed 2D point cloud from `1. Exact 2D Projection` → `2. Tight Windowed Cut` → `3. Quantized Grid` → `4. Noisy + Partial Dropout`.
  - **`Quantization Δ` (`0.05`–`0.55`, default `0.22`):** Snaps 2D coordinates onto a square grid of spacing $\Delta$ (active in modes 3 and 4).
  - **`Noise jitter σ` (`0.0`–`0.45`, default `0.14`):** Adds coordinate jitter on top of quantization and 30% dropout (active in mode 4).
  - **`New Secret Angle` / `Reveal Hidden Lattice`:** Picks a hidden $(\theta_4, \theta_5)$ orientation behind the veiled 3D panel, then lifts the veil to check your diagnosis.

### Tab 4: `About`

- Summarizes the experiment, lists all pointer and keyboard shortcuts (`Drag`, `Scroll`, `Hover/Click`, `←`/`→`, `Space`, `S`/`,`, `H`, double-click slider to reset), and links to the companion page, demo series, and [Mathematical Glossary](../../../../glossary/index.html).

---

## 4. Hands-On Browser Labs (Predict → Observe → Explain)

### Lab 1 — Rational vs. Golden Slopes in 1D (Stage 0)

1. **Setup:** Open Stage `0 · Line & Grid`.
2. **Predict:** If you change `Line slope m` from `Golden 1/φ` (`0.6180`) to `Rational 1/2` (`0.5000`), will the `Tile word` at the bottom still have two different lengths, and will it repeat?
3. **Observe:** Click **`Rational 1/2`**. Watch the bottom bar and `Tile word` readout, then click **`Golden 1/φ`** and compare the `L/S ratio`. Slowly drag `Strip half-width` down to `0.25` and up to `1.05`.
4. **Explain:** At rational slope $1/2$, the cutting line passes through equivalent lattice offsets every $\Delta x = 2, \Delta y = 1$, forcing an exact periodic pattern. At irrational slope $1/\phi$, no two lattice points ever share the exact same perpendicular distance, so the projection produces the aperiodic Fibonacci word (`L/S ≈ 1.618`). Narrowing the strip below the canonical width leaves gaps; widening it admits extra points that split intervals.

### Lab 2 — Ordinary Tilt vs. Impossible Rotation (Stages 1 → 2)

1. **Setup:** Switch to Stage `1 · Ordinary Cube`. Drag in the 3D panel to orbit and confirm it is an ordinary cubic grid.
2. **Predict:** Can any combination of `Tilt X` and `Tilt Y` in Stage 1 make the `e₄` or `e₅` bars in the bottom-left legend grow above `ghost`?
3. **Observe:** Scrub `Tilt X` and `Tilt Y` in Stage 1 (`e₄` and `e₅` stay `ghost`). Now advance to Stage `2 · Impossible Rotations` and slowly drag `Dim 4 (θ₄)` from `0` to `1`, keeping your eyes on the amber **`e₄`** landmark and the `e₁…e₅` bars.
4. **Explain:** Ordinary 3D rotations act only on rows 0–2 of the 5D frame, so they can never mix the hidden 4th and 5th axes into 3D. Turning $\theta_4$ applies an $SO(5)$ rotation in a plane that couples visible space with $e_4$: the cube is not stretched or replaced — its hidden coordinates are rotating into view while the 9 landmarks move continuously.

### Lab 3 — Gliding into Fivefold Penrose Order (Stage 3)

1. **Setup:** Advance to Stage `3 · Penrose Emerges`.
2. **Predict:** As you glide smoothly between Cube `(0, 0)` and Penrose `(1, 1)`, what happens to the **2D basis shadows** rosette in the bottom-left corner of the 2D panel?
3. **Observe:** Press `Space` (or click **`Back to Cube`**, then **`Glide to Penrose`**) and watch both the 3D shadow and the 2D basis rosette. Then open `Visuals` and toggle **`Exact P3 Penrose dual tiles`** off and on while adjusting `Slab thickness τ` and `Window radius w`.
4. **Explain:** At `(1, 1)`, all five unit vectors of $\mathbb{Z}^5$ project with equal length $\sqrt{2/5}$ at $72^\circ$ spacing, forming a symmetric 5-star. With `Exact P3 Penrose dual tiles` enabled, the 2D panel renders de Bruijn's exact dual pentagrid (clean non-overlapping $72^\circ$ teal and $36^\circ$ amber rhombi); turning it off reveals the raw BFS slab-and-disk cut-and-project slice directly controlled by $\tau$ and $w$.

### Lab 4 — Teleporting Across the $\sqrt{5}$ Mirror (Stage 4)

1. **Setup:** Advance to Stage `4 · The √5 Mirror` and open `Settings → Analysis`.
2. **Predict:** If you hover over a vertex near the far right edge of the 2D Penrose tiling (large $x_\parallel = a + b\sqrt{5}$), where will its Galois conjugate $x_\perp = a - b\sqrt{5}$ land in the inset plot?
3. **Observe:** Hover across vertices near the outer rim of the 2D tiling and watch the bright cyan dot in the inset (`Galois-Conjugate Plot`) and the `ℚ(√5) Algebraic Mirror` readout (`Physical x∥`, `Conjugate x⊥`, `Field norm`).
4. **Explain:** Even when $a$ and $b$ are both large, every accepted Penrose vertex has $a$ and $b\sqrt{5}$ nearly cancelling in $a - b\sqrt{5}$ so that $x_\perp$ remains trapped inside the narrow shaded horizontal band! That algebraic cancellation is *literally* the geometric cut-and-project acceptance window.

### Lab 5 — When Does Noise Erase Hidden 5D Order? (Stage 5)

1. **Setup:** Advance to Stage `5 · Hide Orientation` and open `Settings → Analysis`.
2. **Predict:** At what degradation level — `Tight Windowed Cut`, `Quantized Grid`, or `Noisy + Partial Dropout` — do the 10-fold Bragg peaks in $S(k)$ and the 5 golden bars in the pair-angle histogram finally break down?
3. **Observe:** Step through all four `Mode` options in order, noting the `Bragg clarity %` and `peaks` count at each step. In `3. Quantized Grid`, sweep `Quantization Δ` from `0.05` up to `0.55`; in `4. Noisy + Partial Dropout`, sweep `Noise jitter σ` from `0.00` to `0.45`. Finally, click **`New Secret Angle`**, guess whether the veiled lattice is 5-fold Penrose, 4-fold Cubic, or mixed from the spectrum alone, and click **`Reveal Hidden Lattice`** to check.
4. **Explain:** Tight windowing preserves long-range phase coherence, so Bragg peaks stay sharp. Coarse quantization ($\Delta \gtrsim 0.35$) imposes a competing 4-fold square-grid periodicity on the spectrum, while strong coordinate jitter ($\sigma \gtrsim 0.25$) washes out high-$k$ Bragg spots (the Debye–Waller effect), gradually erasing the fingerprint of the hidden 5D integer grid.

---

## 5. Where to Go Next

- **Full Formal Spec & Discrepancy Audit:** [Algorithm and Mathematical Formulation](../algorithm-and-math.md)
- **Narrated Video Walkthroughs (5 Episodes):** [Demo Series](../../demo/series/index.html)
- **Site-Wide Terminology:** [Mathematical Glossary](../../../../glossary/index.html)
