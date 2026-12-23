# Implementation Plan: Penrose via Dimensional Projection

> **Tagline:** *Penrose isn't disorder. It's a cube viewed from somewhere you can't look.*

## 1. Goals & Architecture Constraints

- **Target:** A self-contained, static, interactive web application built with **plain HTML, CSS, and ES6 modules** (no build step, no bundler, no external runtime dependencies).
- **Pedagogical Core:**
  1. **Operational extra dimensions:** Never ask the user to "imagine 5D." Start with a familiar 3D cubic lattice and introduce extra dimensions as *new independent rotation controls* whose effects are observed in 3D and 2D.
  2. **Perceptual continuity:** The ordinary cubic lattice $\mathbb{Z}^3$ is explicitly the $(\theta_4, \theta_5) = (0, 0)$ special case of $\mathbb{Z}^5$. Permanently color a handful of landmark vertices/edges so users can track the *same* points continuously from cube $\to$ 3D quasiperiodic shadow $\to$ 2D Penrose tiling.
  3. **Separate selection from projection:** Make the acceptance slab/window physical and visible so users intuitively grasp *cut-and-project* ($\text{rotate} \to \text{select nearby points} \to \text{project}$).
  4. **Geometric-to-algebraic bridge:** Reveal that the 5D projection and $\mathbb{Q}(\sqrt{5})$ Galois conjugation are two coordinate descriptions of the same structure.

---

## 2. File Structure

```text
penrose-demo/
├── index.html              # Single-page shell, stage navigation, viewports, controls
├── styles.css              # Dark-mode editorial scientific aesthetic, responsive layout
└── src/
    ├── main.js             # App state store, animation loop, stage orchestration
    ├── math/
    │   ├── vec.js          # Lightweight n-D vector & matrix helpers (3D, 5D)
    │   ├── so5.js          # Continuous SO(5) frame interpolation: I_5 <-> Penrose frame
    │   ├── cutProject.js   # BFS cut-and-project generator for Z^2, Z^3, Z^5 + rhomb extraction
    │   ├── algebra.js      # Q(sqrt(5)) / Z[phi] embedding, conjugate map, Beatty/window check
    │   └── recovery.js     # Stage 5 analysis: 2D diffraction/FFT peaks & pair-difference hints
    ├── viz/
    │   ├── camera3d.js     # Orbit/pan/zoom 3D camera + depth sorting
    │   ├── canvas3d.js     # 3D shadow renderer (lattice, ghost axes, landmarks, cutting slab)
    │   ├── canvas2d.js     # 2D projected slice renderer (grid, Penrose rhombi, basis shadows)
    │   ├── windowInset.js  # Perpendicular-space acceptance window & Galois-plane plot
    │   └── ladder1d.js     # Stage 0 renderer: 2D square lattice sliced by a 1D line + strip
    └── ui/
        ├── stages.js       # Narrative chapter definitions, presets, copy, control visibility
        └── controls.js     # Sliders, toggles, linked hover/selection, keyboard shortcuts
```

---

## 3. Mathematical Engine

### 3.1 Continuous $SO(5)$ Frame: Cube $\to$ Penrose

We represent the 5D lattice $\mathbb{Z}^5$ viewed through an orthonormal $5 \times 5$ frame $M(\theta_4, \theta_5) \in SO(5)$ whose rows split into:

- **Rows 0–1 ($E_\parallel$):** The 2D physical projection plane.
- **Row 2 ($d$):** The 3rd visible spatial axis (normal to the 2D cutting plane in the 3D view).
- **Rows 3–4 ($E_\perp^{\text{int}}$):** The 2D hidden perpendicular space.

#### Boundary States

1. **At $(\theta_4, \theta_5) = (0, 0)$:** $M(0, 0) = I_5$.
   - The 3D shadow $Q_3$ is spanned by $(e_1, e_2, e_3)$ — an ordinary 3D cubic lattice $\mathbb{Z}^3$.
   - Basis vectors $e_4, e_5$ project to $(0, 0, 0)$ in 3D and are shown in the UI as **ghost axes** with zero visible length.
2. **At $(\theta_4, \theta_5) = (1, 1)$ (Penrose orientation):** $M(1, 1) = M_{\text{Penrose}} \in SO(5)$, defined by the real eigenvectors of the $5 \times 5$ cyclic permutation matrix:
   - $u_1 = \sqrt{\frac{2}{5}}\big(\cos\frac{2\pi k}{5}\big)_{k=0}^4$, $\quad u_2 = \sqrt{\frac{2}{5}}\big(\sin\frac{2\pi k}{5}\big)_{k=0}^4$ (2D Penrose plane)
   - $d = \frac{1}{\sqrt{5}}(1, 1, 1, 1, 1)$ (3D slice normal)
   - $v_1 = \sqrt{\frac{2}{5}}\big(\cos\frac{4\pi k}{5}\big)_{k=0}^4$, $\quad v_2 = \sqrt{\frac{2}{5}}\big(\sin\frac{4\pi k}{5}\big)_{k=0}^4$ (2D internal Galois-conjugate plane)
   - All five basis vectors $e_1, \dots, e_5$ project onto $E_\parallel$ as the five symmetric $72^\circ$-spaced Penrose directions, and onto $Q_3$ as a 5-fold symmetric umbrella.

#### Smooth Two-Parameter Path

Compute the principal matrix logarithm $A = \log(M_{\text{Penrose}}) \in \mathfrak{so}(5)$ (precomputed once analytically via its two $2 \times 2$ real Schur rotation blocks in orthogonal 2-planes, with rotation angles $\alpha_1, \alpha_2$). Then:
$$M(\theta_4, \theta_5) = \exp\!\big(\theta_4 A_1 + \theta_5 A_2\big)$$
where $A_1, A_2 \in \mathfrak{so}(5)$ are the two commuting plane-rotation generators of $A = A_1 + A_2$.

- **Why this works well:**
  - $M(0, 0) = I_5$ exactly.
  - $M(1, 1) = M_{\text{Penrose}}$ exactly.
  - Varying $\theta_4$ alone activates the first hidden rotation plane (3D $\leftarrow$ 4D); varying $\theta_5$ activates the second (3D $\leftarrow$ 5D).
  - $M(\theta_4, \theta_5)$ stays strictly orthonormal ($SO(5)$) at every intermediate slider value—no shearing or distortion.
- Ordinary 3D rotations $(\alpha, \beta, \gamma) \in SO(3)$ act on rows 0–2 (the visible 3D space), independent of $(\theta_4, \theta_5)$.

### 3.2 Fast Cut-and-Project Lattice Generator (BFS)

Enumerating $[-R, R]^5$ naively is $O((2R+1)^5)$ and too slow for 60fps interaction. Instead:

1. Start a Breadth-First Search (BFS) from the integer origin $n = (0,0,0,0,0) \in \mathbb{Z}^5$ (or nearest lattice point to the slice offset $\gamma$).
2. For each candidate $n \in \mathbb{Z}^5$, compute its projected coordinates $p = M(\theta_4, \theta_5)(n - \gamma)$:
   - Physical 2D: $(p_0, p_1)$, Slice height: $p_2$, Internal 2D: $(p_3, p_4)$.
3. Accept $n$ if:
   - $\|(p_0, p_1)\| \le R_{\text{phys}}$ (visible viewport radius),
   - $|p_2| \le \tau_{\text{slab}}$ (visible 3D cutting slab thickness), and
   - $(p_3, p_4) \in W_{\text{int}}$ (internal acceptance window: disk or projected unit-cube decagon, scaled by user window control).
4. Expand neighbors $n \pm e_k$ ($k = 0 \dots 4$) only from accepted nodes (with a small search margin so connected components aren't missed).
5. **2-Face / Rhombus Extraction:** For each accepted vertex $n$ and pair $0 \le i < j < 5$, emit the projected parallelogram $(n, n+e_i, n+e_i+e_j, n+e_j)$ when all four vertices are accepted (and in Penrose mode, apply the exact de Bruijn dual-plane intersection check against $\pi_\perp([0,1]^5)$ so the 2D tiling consists strictly of non-overlapping thick $72^\circ$ and thin $36^\circ$ P3 rhombi).
6. **Persistent Landmarks:** Track a fixed set of integer coordinates (e.g., $0$, $e_1$, $e_2$, $e_3$, $e_4$, $e_5$, $e_1+e_2$, $e_1+e_4$, etc.) with distinct, permanent colors regardless of whether they currently lie inside the slab, so users can watch them migrate as $(\theta_4, \theta_5)$ change.

### 3.3 Algebraic View ($\mathbb{Q}(\sqrt{5})$)

At the Penrose orientation (and in the Stage 0 Fibonacci warmup):

- Every projected 1D/2D coordinate belongs to $\mathbb{Z}[\phi]$ (or $\mathbb{Z}[\zeta_5]$ in 2D, whose real/projected components lie in $\mathbb{Q}(\sqrt{5})$).
- Map each lattice point $n \in \mathbb{Z}^5$ to its exact algebraic pair:
  - **Physical embedding:** $x_\parallel = a + b\sqrt{5}$ (using $\cos\frac{2\pi}{5} = \frac{\sqrt{5}-1}{4}$).
  - **Galois-conjugate embedding:** $x_\perp = a - b\sqrt{5}$ (swapping $\sqrt{5} \mapsto -\sqrt{5}$, which maps $\cos\frac{2\pi k}{5} \mapsto \cos\frac{4\pi k}{5}$ — literally the internal plane $(v_1, v_2)$!).
- Hovering or clicking any vertex highlights it simultaneously in:
  1. The 3D shadow $Q_3$,
  2. The 2D Penrose plane $E_\parallel$,
  3. The perpendicular/conjugate window $E_\perp$, and
  4. The algebraic inspector showing $n \in \mathbb{Z}^5$, $a + b\sqrt{5}$, and $a - b\sqrt{5}$.

---

## 4. Narrative Arc & Interactive Stages

The app uses a clean top/side **Chapter Stepper** (users can step through linearly or jump to any stage, plus a "Free Explore" mode that unlocks all controls):

| Stage | Title | Dimensional Step | Core Interaction & Reveal |
| :--- | :--- | :--- | :--- |
| **0** | **Warmup: A Line Through a Grid** | $1\text{D} \leftarrow 2\text{D}$ | Drag the slope of a line + slab thickness through $\mathbb{Z}^2$. Rational slope $\to$ periodic spacing; golden slope $1/\phi$ $\to$ aperiodic Fibonacci word. Establishes *cut-and-project* visually. |
| **1** | **The Ordinary Cube** | $2\text{D} \leftarrow 3\text{D}$ | Transparent $\mathbb{Z}^3$ lattice + movable 2D cutting plane with glowing slab thickness. Standard 3D orbit/rotation controls. Selected points collapse onto the 2D view, forming familiar regular grids. No mention of Penrose yet. |
| **2** | **Impossible Rotations** | $3\text{D} \leftarrow 4\text{D}, 5\text{D}$ | Unlock $\theta_4$ (*Rotate into Dim 4*) and $\theta_5$ (*Rotate into Dim 5*) starting at $(0, 0)$. Ghost axes $e_4, e_5$ grow out of the origin; landmark points drift in ways impossible for rigid 3D motion. The cube reveals itself as a shadow of $\mathbb{Z}^5$. |
| **3** | **Penrose Emerges** | $2\text{D} \leftarrow 5\text{D}$ | Snap or glide $(\theta_4, \theta_5) \to (1, 1)$. All 5 basis vectors form a symmetric 5-star. Toggle "Show Rhombi" and adjust slab/window to flatten selected 2-faces into an exact P3 Penrose tiling. Punchline: *"Nothing random happened."* |
| **4** | **The $\sqrt{5}$ Mirror** | $\mathbb{Z}^5 \leftrightarrow \mathbb{Q}(\sqrt{5})$ | Split view pairing the geometric projection with the algebraic $\mathbb{Z}[\sqrt{5}]$ table & Galois-conjugate plot $(a+b\sqrt{5}, a-b\sqrt{5})$. Hovering a vertex links all views to show that "hidden dimension" = "algebraic conjugate." |
| **5** | **Epilogue: Hide the Orientation** | Inverse Problem | Hide $(\theta_4, \theta_5)$ and rotate to a random/secret orientation. Progressively degrade the 2D observation: *Exact projection* $\to$ *Windowed* $\to$ *Quantized* $\to$ *Noisy/Partial*. Run built-in 2D Fourier / diffraction peak & difference-vector probes to see when hidden integer regularity can still be recovered. |

---

## 5. UI / UX & Visual Design

- **Layout:**
  - **Header:** App title, tagline, and horizontal 6-stage stepper with brief contextual narrative banner.
  - **Main Workspace (Split Canvas):**
    - **Left/Primary Viewport:** 3D Interactive Shadow ($Q_3$) with orbit/zoom, glowing cutting slab, ghost axes $e_1 \dots e_5$, and persistent colored landmarks.
    - **Right/Secondary Viewport:** 2D Projected Slice ($E_\parallel$) showing the resulting 2D lattice / Penrose rhombi, plus a toggleable **Perpendicular Window Inset** ($E_\perp$) showing where points land relative to the acceptance window.
    - *(In Stage 0, the workspace shows the 2D grid + 1D strip; in Stage 4, the algebraic inspector opens alongside; in Stage 5, the 3D view is veiled behind a "Reveal Hidden Lattice" toggle.)*
  - **Control Dock:** Contextual sliders that progressively unlock per stage (3D angles, slab thickness $\tau$, slice offset $\gamma$, $\theta_4$, $\theta_5$, window radius, "Animate to Penrose" button, display toggles for edges/rhombi/landmarks/ghost axes).
- **Visual Style:**
  - Deep slate/ink background (`#0b0f17`), crisp vector lines on HiDPI Canvas 2D (`devicePixelRatio` scaled).
  - Distinct semantic colors:
    - Lattice edges: muted cool gray/blue with depth-based alpha.
    - Slab / accepted points: warm amber/gold glow.
    - Thick Penrose rhombi vs. Thin Penrose rhombi: harmonious dual-tone fills (e.g., teal/indigo and amber/coral) with subtle borders.
    - 5 basis vectors $e_1 \dots e_5$ and landmark vertices: 5 high-contrast, colorblind-friendly hues maintained consistently across all views.
- **Performance:**
  - Target 60fps during continuous slider dragging via BFS pruning, typed arrays where helpful, and dirty-flag rendering (redraw only on state/camera change or active animation).

---

## 6. Implementation Milestones

1. **Milestone 1 — Math Core & Rendering Shell**
   - Scaffold `index.html`, `styles.css`, `src/main.js`.
   - Implement `vec.js`, `so5.js` (exact $I_5 \to M_{\text{Penrose}}$ interpolation), and `cutProject.js` (BFS lattice + face/rhomb extraction).
   - Build `camera3d.js`, `canvas3d.js`, and `canvas2d.js` with HiDPI rendering, ghost axes, and landmark tracking.
2. **Milestone 2 — Narrative Stages 0–3**
   - Build Stage 0 (`ladder1d.js`) for the 1D $\leftarrow$ 2D Fibonacci/Sturmian warmup.
   - Wire `stages.js` and `controls.js` for Stages 1–3, including smooth animated transitions ("Glide to Penrose"), visible cutting slab, and perpendicular window inset (`windowInset.js`).
3. **Milestone 3 — Stage 4: Algebraic $\mathbb{Q}(\sqrt{5})$ View**
   - Implement `algebra.js` to compute exact integer coefficients $(a, b)$ in $\mathbb{Q}(\sqrt{5})$ for projected points.
   - Add linked hover/click highlighting across 3D shadow, 2D tiling, conjugate window, and algebraic coordinate inspector.
4. **Milestone 4 — Stage 5: Recovery Sandbox & Polish**
   - Implement `recovery.js` (quantization, jitter, dropout, 2D diffraction / pair-difference spectrum visualization, and secret-orientation reveal).
   - Responsive layout polish, keyboard shortcuts (arrows for stages, Space to animate), and edge-case verification.

---

## 7. Verification Checklist

- [ ] **Static serving:** Runs cleanly via `python3 -m http.server` with zero console errors and zero external network requests.
- [ ] **Exact $SO(5)$ endpoints:** Verify $M(0,0) = I_5$ (exact cubic $\mathbb{Z}^3$) and $M(1,1) = M_{\text{Penrose}}$ with $M^T M = I_5$ to $< 10^{-12}$ across all $(\theta_4, \theta_5)$.
- [ ] **Exact Penrose geometry:** At Stage 3, verify all emitted 2D tiles are valid P3 thick ($72^\circ/108^\circ$) and thin ($36^\circ/144^\circ$) rhombi with equal edge lengths and no overlaps/gaps.
- [ ] **Continuous landmarks:** Confirm landmark points move smoothly without jumping or disappearing as $(\theta_4, \theta_5)$ scrub between $0$ and $1$.
- [ ] **Algebraic consistency:** Confirm Galois conjugation $a + b\sqrt{5} \mapsto a - b\sqrt{5}$ matches the perpendicular-space coordinates plotted in the window inset.
- [ ] **Responsiveness:** Smooth 60fps interaction while dragging $\theta_4, \theta_5$, 3D orbit, and slab thickness.
