# Algorithm and Mathematical Formulation — Penrose via Dimensional Projection

This document is the code-grounded technical specification for `Math/experiments/penrose-demo/`. Every equation, parameter default, and algorithmic step maps directly to the ES6 source modules under `src/`.

---

## 1. System Architecture Overview

The application is a zero-dependency static ES6 module web app (`index.html` + `src/`). Its core pipeline maps an integer lattice ($\mathbb{Z}^2$ in Stage 0; $\mathbb{Z}^5$ in Stages 1–5) through an orthonormal projection frame, selects points inside a bounded perpendicular window, and renders synchronized 3D, 2D, perpendicular/Galois, and spectral views.

```mermaid
flowchart LR
    U["UI State & Sliders<br/>(src/ui/controls.js)"] --> M5["SO(5) Frame M(θ₄, θ₅)<br/>+ 3D Tilt R₃<br/>(src/math/so5.js)"]
    M5 --> BFS["5D BFS Cut-and-Project<br/>(src/math/cutProject.js)"]
    M5 --> P3["Exact de Bruijn Pentagrid<br/>(src/math/cutProject.js)"]
    BFS --> V3["3D Shadow Q₃<br/>(src/viz/canvas3d.js)"]
    BFS --> V2["2D Slice E∥<br/>(src/viz/canvas2d.js)"]
    P3 --> V2
    BFS --> WI["E⊥ Window / Galois Plot<br/>(src/viz/windowInset.js)"]
    P3 --> ALG["ℚ(√5) Algebraic Mirror<br/>(src/math/algebra.js)"]
    ALG --> WI
    BFS --> REC["Degradation & Diffraction S(k)<br/>(src/math/recovery.js)"]
    REC --> WI
```

---

## 2. Continuous $SO(5)$ Projection Frame

**Source:** `src/math/so5.js` (`buildPenroseFrame`, `jacobiSymmetric5`, `decomposeSO5`, `planeRotation5`, `getSO5Frame`, `applyVisible3DRotation`, `getProjectedBasis`).

### 2.1 Canonical 5-Fold Penrose Frame $M_{\text{Penrose}}$

Let $e_0, \dots, e_4$ denote the standard basis of $\mathbb{R}^5$ (labeled $e_1, \dots, e_5$ in the UI). The canonical 5-fold orthonormal frame $M_{\text{Penrose}} \in SO(5)$ is constructed in `buildPenroseFrame()` from the real eigenvectors of the $5 \times 5$ cyclic permutation matrix:

$$
M_{\text{Penrose}} = \begin{pmatrix} u_1^T \\ u_2^T \\ d^T \\ v_1^T \\ v_2^T \end{pmatrix} \in \mathbb{R}^{5 \times 5}
$$

with row entries for $k \in \{0, 1, 2, 3, 4\}$:

$$
\begin{aligned}
(u_1)_k &= \sqrt{\frac{2}{5}} \cos\!\left(\frac{2\pi k}{5}\right), &
(u_2)_k &= \sqrt{\frac{2}{5}} \sin\!\left(\frac{2\pi k}{5}\right), \\
d_k &= \frac{1}{\sqrt{5}}, \\
(v_1)_k &= \sqrt{\frac{2}{5}} \cos\!\left(\frac{4\pi k}{5}\right), &
(v_2)_k &= \pm\sqrt{\frac{2}{5}} \sin\!\left(\frac{4\pi k}{5}\right).
\end{aligned}
$$

The five rows decompose $\mathbb{R}^5 = E_\parallel \oplus \mathbb{R} d \oplus E_\perp^{\text{int}}$:

- **Rows 0–1 ($E_\parallel$):** 2D physical projection plane $(x, y)$.
- **Row 2 ($d$):** 3rd visible spatial axis $z$ (normal to the 2D cutting plane in the 3D viewport $Q_3$).
- **Rows 3–4 ($E_\perp^{\text{int}}$):** 2D hidden internal (phason/perpendicular) space $(u, v)$.

To guarantee orientation-preserving motion from $I_5$, `buildPenroseFrame()` evaluates $\det(M)$ via Gaussian elimination with partial pivoting (`det5(M)`) and negates row 4 ($v_2$) whenever $\det(M) < 0$, ensuring $M_{\text{Penrose}} \in SO(5)$ with $M_{\text{Penrose}}^T M_{\text{Penrose}} = I_5$ and $\det(M_{\text{Penrose}}) = +1$.

### 2.2 Two-Parameter Geodesic Decomposition in $SO(5)$

Any matrix $M \in SO(5)$ fixes at least one unit axis and acts as a pair of commuting 2D rotations in two mutually orthogonal 2-planes. In `decomposeSO5(M)`:

1. Form the symmetric part $H = \frac{1}{2}(M + M^T)$, whose eigenvalues are $\{1, \cos\alpha_1, \cos\alpha_1, \cos\alpha_2, \cos\alpha_2\}$.
2. Diagonalize $H$ using a 40-sweep symmetric Jacobi eigensolver (`jacobiSymmetric5`, stopping when $\max_{p < q} |A_{pq}| < 10^{-14}$).
3. Sort eigenvalues descending: index $0$ is the fixed axis ($\lambda \approx 1$), and pairs $(1, 2)$ and $(3, 4)$ span the two orthogonal 2-planes with orthonormal bases $(p_m, q_m)$ ($m \in \{1, 2\}$).
4. Measure each plane's exact rotation angle via $\cos\alpha_m = p_m^T M p_m$ and $\sin\alpha_m = q_m^T M p_m$ (flipping $q_m \mapsto -q_m$ if $\sin\alpha_m < 0$ so $\alpha_m \in [0, \pi]$).
5. Order the two planes so plane 0 maximizes coupling into coordinate index 3 ($p[3]^2 + q[3]^2$, corresponding to $e_4$) and plane 1 corresponds to $e_5$.

Each plane rotation is evaluated analytically via the 5D Rodrigues formula (`planeRotation5`) with skew-symmetric generator $B_m = q_m p_m^T - p_m q_m^T$ (satisfying $B_m^2 = -(p_m p_m^T + q_m q_m^T)$):

$$
R_m(\alpha) = \exp(\alpha B_m) = I_5 + \sin(\alpha)\,B_m + (1 - \cos(\alpha))\,B_m^2.
$$

Because the two planes are mutually orthogonal, $R_1$ and $R_2$ commute, and `getSO5Frame(theta4, theta5)` evaluates:

$$
M(\theta_4, \theta_5) = R_1(\theta_4 \alpha_1)\,R_2(\theta_5 \alpha_2) \in SO(5).
$$

- At $(\theta_4, \theta_5) = (0, 0)$, $M(0, 0) = I_5$ exactly, so $e_1, e_2, e_3$ form the standard 3D cubic lattice $\mathbb{Z}^3$ and $e_4, e_5$ have zero visible 3D length ("ghost axes").
- At $(\theta_4, \theta_5) = (1, 1)$, $M(1, 1) = M_{\text{Penrose}}$ exactly, and all five basis vectors project onto $E_\parallel$ as a symmetric 5-pointed star of length $\sqrt{2/5}$.
- For every $(\theta_4, \theta_5) \in \mathbb{R}^2$, $M^T M = I_5$ to machine precision without shearing or distortion.

### 2.3 Ordinary 3D Tilt $R_3$

In `src/main.js` (`recomputeGeometry`) and `src/math/so5.js` (`applyVisible3DRotation`), ordinary 3D tilt sliders (`rotX`, `rotY`, with `rotZ = 0`) construct $R_3 = R_z(0) R_y(\text{rotY}) R_x(\text{rotX})$ via `mat3FromEuler(rotX, rotY, 0)` (`src/math/vec.js`) and left-multiply only the visible 3D rows $(0, 1, 2)$ of $M(\theta_4, \theta_5)$:

$$
M_5 = \begin{pmatrix} R_3 & 0 \\ 0 & I_2 \end{pmatrix} M(\theta_4, \theta_5).
$$

---

## 3. Cut-and-Project Lattice Generators

**Source:** `src/math/cutProject.js` (`projectPoint5`, `generateCutProject5D`, `generateExactPenroseRhombi`, `generateCutProject1D`).

### 3.1 Projection Map

For an integer lattice vector $n \in \mathbb{Z}^5$ and constant shift $\gamma \in \mathbb{R}^5$, `projectPoint5(M5, n, gamma)` computes:

$$
p = (x, y, z, u, v)^T = M_5 (n - \gamma), \qquad r_2 = \sqrt{x^2 + y^2}, \qquad r_\perp = \sqrt{u^2 + v^2}.
$$

In `src/main.js`, $\gamma$ is fixed to the generic zero-sum Penrose shift `DEFAULT_PENROSE_GAMMA = [0.13, -0.27, 0.31, -0.19, 0.02]` ($\sum_k \gamma_k = 0$), which avoids singular vertex collisions in the dual pentagrid.

### 3.2 5D BFS Cut-and-Project (`generateCutProject5D`)

Enumerating $[-R, R]^5$ directly is $O((2R+1)^5)$. Instead, `generateCutProject5D` runs a Breadth-First Search from $n_{\text{start}} = \operatorname{round}(\gamma) = (0,0,0,0,0)$ over `dims` axes (`dims = 5` when `includeExtraDims && !nearCube`, else `dims = 3`, where `nearCube` is $|\theta_4| < 0.01 \land |\theta_5| < 0.01$).

- **Search envelope** (widened to prevent pinching off BFS connectivity):
  $$r_2 \le R_{\text{phys}} + 0.9, \qquad |z| \le R_z + 0.9, \qquad r_\perp \le \max(w + 0.85, 1.35), \qquad |\text{visited}| < \text{maxNodes}.$$
- **Visible 3D shadow $Q_3$ (`nodes3D`):**
  $$r_2 \le R_{\text{phys}}, \qquad |z| \le R_z, \qquad r_\perp \le w.$$
- **2D cutting-slab selection (`acceptedNodes`):**
  $$n \in Q_3 \quad \text{and} \quad |z| \le \tau_{\text{slab}}.$$
- **2-Faces (`quads2D`):** For each accepted vertex $n$ and axis pair $0 \le i < j < \text{dims}$, if $n+e_i$, $n+e_j$, and $n+e_i+e_j$ are all accepted and the 2D parallelogram area $|(p_A - p) \times (p_B - p)| > 0.08$, the quad $(p, p_A, p_{AB}, p_B)$ is emitted.
- **Persistent Landmarks (`LANDMARKS`):** Nine fixed integer points ($0$, $e_1\dots e_5$, $e_1+e_2$, $e_1+e_4$, $e_2+e_5$) are always projected regardless of slab or window clipping so readers can track them continuously across all $(\theta_4, \theta_5)$.

### 3.3 Exact de Bruijn Pentagrid P3 Penrose Generator (`generateExactPenroseRhombi`)

When `usePenroseRhombi` is active (or automatically cached in Stage 3 when $\sqrt{(\theta_4-1)^2 + (\theta_5-1)^2} < 0.12$ and in Stage 4), `generateExactPenroseRhombi` constructs an exact, gap-free, overlap-free P3 Penrose rhomb tiling using de Bruijn's dual pentagrid method:

1. Define the five unit star vectors $e_k = (\cos\frac{2\pi k}{5}, \sin\frac{2\pi k}{5})$ for $k = 0 \dots 4$.
2. For each pair $0 \le i < j < 5$ and integers $k_i, k_j \in [-\text{gridRange}, \text{gridRange}]$ (`gridRange = 5`), solve the 2×2 intersection of grid lines:
   $$x \cdot e_i + \gamma_i = k_i, \qquad x \cdot e_j + \gamma_j = k_j.$$
3. Discard intersections with $\|(x, y)\| > 1.15\,R_{\text{phys}}$.
4. Compute the dual $\mathbb{Z}^5$ base vertex $n$:
   $$n_m = \begin{cases} k_i & m = i, \\ k_j & m = j, \\ \lceil x \cdot e_m + \gamma_m \rceil & m \notin \{i, j\}. \end{cases}$$
5. Form the 4 vertices $(n, n+e_i, n+e_i+e_j, n+e_j)$, project them through the *current* $M_5$, and keep the rhombus if its projected center satisfies $\sqrt{c_x^2 + c_y^2} \le R_{\text{phys}}$ (`3.9` in `main.js`).
6. Classify the tile by angular separation $s = \min(j - i, 5 - (j - i))$:
   - $s = 1$ ($72^\circ / 108^\circ$): **thick** rhombus.
   - $s = 2$ ($36^\circ / 144^\circ$): **thin** rhombus.

### 3.4 Stage 0: 1D $\leftarrow$ 2D Fibonacci / Sturmian Ladder (`generateCutProject1D`)

For $(i_x, i_y) \in \mathbb{Z}^2 \cap [-7, 7]^2$, slope $m$, angle $\alpha = \arctan(m)$, and fixed offset $c = 0.12$:

$$
x_\parallel = i_x \cos\alpha + i_y \sin\alpha, \qquad x_\perp = -i_x \sin\alpha + i_y \cos\alpha - c.
$$

Points with $|x_\perp| \le s_{1\text{D}}$ (`stripHalfWidth`) are accepted, sorted by $x_\parallel$, and differenced into consecutive intervals $\Delta_r = x_{\parallel, r+1} - x_{\parallel, r}$. Let $L_{\min} = \min_r \Delta_r$, $L_{\max} = \max_r \Delta_r$, and $L_{\text{mid}} = \frac{1}{2}(L_{\min} + L_{\max})$. Each interval is classified as `M` if $L_{\max} - L_{\min} < 0.03$, otherwise `L` ($\Delta_r \ge L_{\text{mid}}$) or `S` ($\Delta_r < L_{\text{mid}}$). At the golden slope $m = 1/\phi = \frac{\sqrt{5}-1}{2} \approx 0.6180$, the canonical strip yields a Sturmian Fibonacci word with $L_{\max}/L_{\min} = \phi \approx 1.618$.

---

## 4. Stage 4: The $\mathbb{Q}(\sqrt{5})$ Algebraic Mirror

**Source:** `src/math/algebra.js` (`computeAlgebraicCoords`, `formatQSqrt5`).

Because $\cos(0) = 1$, $\cos(\frac{2\pi}{5}) = \cos(\frac{8\pi}{5}) = \frac{\sqrt{5}-1}{4}$, and $\cos(\frac{4\pi}{5}) = \cos(\frac{6\pi}{5}) = \frac{-\sqrt{5}-1}{4}$, the unshifted, unnormalized $x$-projection of any $n = (n_0, n_1, n_2, n_3, n_4) \in \mathbb{Z}^5$ lies exactly in $\mathbb{Q}(\sqrt{5})$:

$$
x_{\text{raw}}(n) = \sum_{k=0}^{4} n_k \cos\!\left(\frac{2\pi k}{5}\right) = a + b\sqrt{5},
$$

where the rational-quarter coefficients are:

$$
a = \frac{4 n_0 - (n_1 + n_2 + n_3 + n_4)}{4}, \qquad b = \frac{(n_1 + n_4) - (n_2 + n_3)}{4}.
$$

Applying the nontrivial Galois automorphism $\sigma \in \operatorname{Gal}(\mathbb{Q}(\sqrt{5})/\mathbb{Q})$, $\sigma(\sqrt{5}) = -\sqrt{5}$, swaps $\cos(\frac{2\pi k}{5}) \leftrightarrow \cos(\frac{4\pi k}{5})$ and yields the exact internal perpendicular coordinate (up to the common orthonormal factor $\sqrt{2/5}$):

$$
x_{\text{raw}}^\star(n) = a - b\sqrt{5} = \sum_{k=0}^{4} n_k \cos\!\left(\frac{4\pi k}{5}\right), \qquad x_\parallel = \sqrt{\frac{2}{5}}\,x_{\text{raw}}, \qquad x_\perp = \sqrt{\frac{2}{5}}\,x_{\text{raw}}^\star.
$$

The inspector also displays the algebraic field norm $N_{\mathbb{Q}(\sqrt{5})/\mathbb{Q}}(a + b\sqrt{5}) = a^2 - 5b^2$ and internally computes the $\mathbb{Z}[\phi]/4$ decomposition $a + b\sqrt{5} = (a - b) + (2b)\phi$.

---

## 5. Stage 5: Observation Degradation and Spectral Recovery Probes

**Source:** `src/math/recovery.js` (`mulberry32`, `degradePoints`, `computeDiffraction2D`, `computeAngleHistogram`).

### 5.1 Deterministic Degradation Pipeline (`degradePoints`)

Starting from the BFS slab-accepted 2D points (`lattice.acceptedNodes`), `degradePoints` uses a seeded Mulberry32 PRNG (`seed = 1337`) so slider scrubs are deterministic:

1. **`exact`:** returns all points unmodified.
2. **`windowed`:** keeps only points with $r_\perp \le 0.95$.
3. **`quantized`:** applies $r_\perp \le 0.95$, then snaps each coordinate to a square grid of spacing $\Delta$ (`quantStep`):
   $$x \leftarrow \Delta \operatorname{round}(x / \Delta), \qquad y \leftarrow \Delta \operatorname{round}(y / \Delta).$$
4. **`noisy`:** applies $r_\perp \le 0.95$, drops each point independently with probability `dropoutRate = 0.30` (from `main.js`), applies quantization by $\Delta$, and adds independent triangular-distributed jitter $(U_1 + U_2 - 1)\sigma$ with $U_1, U_2 \sim \text{Uniform}[0,1)$ and amplitude $\sigma$ (`noiseAmp`).

### 5.2 2D Structure Factor $S(k_x, k_y)$ (`computeDiffraction2D`)

If $N > 320$, the point set is uniformly strided to $M \le 320$ points. On a $G \times G$ reciprocal-space grid ($G = 44$, $k_{\max} = 11$ in `main.js`), the code evaluates:

$$
S(k_x, k_y) = \frac{1}{M^2} \left| \sum_{j=1}^{M} e^{-i(k_x x_j + k_y y_j)} \right|^2.
$$

Excluding the central forward-scattering peak ($\|k\| \le 1.4$), the Bragg clarity score is defined as:

$$
\text{peakScore} = \min\!\left(1,\; \frac{\max_{\|k\|>1.4} S(k)}{22 \cdot \big(\operatorname{mean}_{\|k\|>1.4} S(k) + 10^{-6}\big)}\right),
$$

displayed in `windowInset.js` as `Bragg clarity XX%` with log-compressed intensity $\log(1 + 45 S) / \log(46)$.

### 5.3 Pair-Difference Angular Histogram (`computeAngleHistogram`)

Over the first $\min(N, 260)$ points, all pairs $(i, j)$ with $0.25 \le \|p_j - p_i\| \le 1.35$ have their undirected direction $\theta = \operatorname{atan2}(y_j - y_i, x_j - x_i) \bmod \pi \in [0, \pi)$ binned into `36` bins ($5^\circ$ each). A bin is counted as a prominent symmetry peak (`peakCount`) when $\max(\text{hist}) > 3$, $\text{hist}[b] \ge 0.45 \max(\text{hist})$, and $\text{hist}[b]$ is a cyclic local maximum.

---

## 6. Complete Symbol and Parameter Table

| Symbol | Code Key / Variable | UI Tab & Label | Default | Valid Range | Meaning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| — | `state.stage` (`st`) | Projection → Dimensional Ladder | `1` | `0..5` (int) | Active narrative chapter (0 = 1D warmup, 1 = Cube, 2 = Rotations, 3 = Penrose, 4 = $\sqrt{5}$ Mirror, 5 = Recovery) |
| — | `state.freeExplore` (`free`) | Projection → Unlock all controls (Free Explore) | `false` | bool | Shows all 3D, 5D, slab, window, and display controls at any stage |
| $m$ | `state.slope1D` (`m`) | Projection → 1D ← 2D Strip Controls → `Line slope m` | `0.6180` ($1/\phi$) | `[0, 1.2]` (step `0.001`) | Slope of the 1D cutting line in $\mathbb{Z}^2$ (Stage 0) |
| $s_{1\text{D}}$ | `state.strip1D` (`s1d`) | Projection → 1D ← 2D Strip Controls → `Strip half-width` | `0.69` | `[0.2, 1.1]` (step `0.01`) | Perpendicular half-width of the Stage 0 acceptance strip |
| $\theta_4$ | `state.theta4` (`t4`) | Projection → Extra-Dimensional Inclination → `Dim 4 (θ₄)` | `0` (Stage 1), `0.35` (Stage 2), `1.0` (Stages 3–5) | `[0, 1]` (step `0.005`) | First $SO(5)$ plane-rotation fraction coupling $e_4$ into visible 3D |
| $\theta_5$ | `state.theta5` (`t5`) | Projection → Extra-Dimensional Inclination → `Dim 5 (θ₅)` | `0` (Stages 1–2), `1.0` (Stages 3–5) | `[0, 1]` (step `0.005`) | Second $SO(5)$ plane-rotation fraction coupling $e_5$ into visible 3D |
| $\text{rot}_x$ | `state.rotX` (`rx`) | Projection → Ordinary 3D Tilt → `Tilt X` | `0` (`0°`) | `[-1.57, 1.57]` rad (step `0.02`) | Ordinary 3D rotation around visible X axis |
| $\text{rot}_y$ | `state.rotY` (`ry`) | Projection → Ordinary 3D Tilt → `Tilt Y` | `0` (`0°`) | `[-1.57, 1.57]` rad (step `0.02`) | Ordinary 3D rotation around visible Y axis |
| $\tau$ | `state.slabHalfThickness` (`slab`) | Projection → Cutting Slab (Selection) → `Slab thickness τ` | `0.55` (Stage 1), `0.62` (Stage 2), `0.65` (Stages 3–5) | `[0.15, 1.6]` (step `0.02`) | Half-thickness of the 3D cutting slab $\|z\| \le \tau$ |
| $w$ | `state.windowRadius` (`win`) | Projection → Perpendicular Window $E_\perp$ → `Window radius w` | `1.05` (Stage 1), `1.08` (Stage 2), `1.15` (Stages 3–4), `1.10` (Stage 5) | `[0.45, 1.6]` (step `0.02`) | Acceptance disk radius $r_\perp \le w$ in internal space $E_\perp$ for BFS |
| — | `state.showSlab` (`sslab`) | Visuals → Visual Layers → `Glowing cutting slab` | `true` | bool | Toggles translucent gold slab planes and gold slab highlighting in 3D |
| — | `state.showRhombi` (`srhomb`) | Visuals → Visual Layers → `Show 2D tiles / rhombi` | `true` (Stages 1, 3, 4), `false` (Stages 2, 5) | bool | Toggles filled 2D quads or Penrose rhombi |
| — | `state.showGhostAxes` (`sghost`) | Visuals → Visual Layers → `Basis & ghost axes (e₁…e₅)` | `true` (Stages 1–3, 5), `false` (Stage 4) | bool | Toggles 3D basis arrows and bottom-left length bar legend |
| — | `state.showLandmarks` (`sland`) | Visuals → Visual Layers → `Persistent colored landmarks` | `true` (Stages 1–4), `false` (Stage 5) | bool | Toggles the 9 permanently colored $\mathbb{Z}^5$ landmark vertices |
| — | `state.usePenroseRhombi` (`p3`) | Visuals → Visual Layers → `Exact P3 Penrose dual tiles` | `false` (Stages 1, 2, 5), `true` (Stages 3, 4) | bool | Switches 2D canvas and $E_\perp$ inset from BFS quads to exact de Bruijn P3 rhombi |
| — | `state.showEdges` (`sedges`) | *(Config / URL only)* | `true` | bool | Toggles 3D and 2D lattice edges (not exposed as a checkbox in Visuals) |
| — | `state.degradeMode` (`deg`) | Analysis → Observation Degradation → `Mode` | `'exact'` | `'exact' \| 'windowed' \| 'quantized' \| 'noisy'` | Stage 5 observation degradation level |
| $\Delta$ | `state.quantStep` (`quant`) | Analysis → Observation Degradation → `Quantization Δ` | `0.22` | `[0.05, 0.55]` (step `0.01`) | Grid-snapping step in `quantized` and `noisy` modes |
| $\sigma$ | `state.noiseAmp` (`noise`) | Analysis → Observation Degradation → `Noise jitter σ` | `0.14` | `[0.0, 0.45]` (step `0.01`) | Half-width of triangular coordinate jitter in `noisy` mode |
| — | `state.dropoutRate` | *(Internal constant)* | `0.30` | `(0, 1)` | Random point dropout probability in Stage 5 `noisy` mode |
| $\gamma$ | `DEFAULT_PENROSE_GAMMA` | *(Internal constant)* | `[0.13, -0.27, 0.31, -0.19, 0.02]` | $\mathbb{R}^5$, $\sum \gamma_k = 0$ | Generic 5D shift vector preventing singular pentagrid intersections |
| — | `camera` | Visuals → 3D Camera / pointer drag | `{ yaw: 0.64, pitch: 0.42, distance: 9.0 }` | `pitch ∈ [-0.48π, 0.48π]`, `distance ∈ [4.2, 18]` | Perspective orbit camera (`fov = 3.2`) |

---

## 7. Frame Loop and Complexity

**Source:** `src/main.js` (`loop`, `recomputeGeometry`, `draw`).

```text
Every requestAnimationFrame(now):
  1. If glide animation active (Space / "Glide to Penrose" / "Back to Cube"):
       u = smoothstep((now - startTime) / duration)
       theta4 = lerp(from4, to4, u);  theta5 = lerp(from5, to5, u)
       dirtyGeom = true;  dirtyDraw = true
  2. If dirtyGeom:
       If stage == 0:
         ladderData = generateCutProject1D(slope1D, strip1D, range=7, offset=0.12)
       Else:
         M5 = applyVisible3DRotation(getSO5Frame(theta4, theta5), mat3FromEuler(rotX, rotY, 0))
         lattice = generateCutProject5D(M5, gamma, physRadius=3.1, zRadius=2.5,
                                        slabHalfThickness, windowRadius, maxNodes=1300)
         If usePenroseRhombi or (stage == 3 and nearPenrose) or stage == 4:
           penroseData = generateExactPenroseRhombi(M5, gamma, gridRange=5, physRadius=3.9)
         If stage == 5:
           degradedPoints = degradePoints(lattice.acceptedNodes, degradeMode, quantStep, noiseAmp)
           diffraction = computeDiffraction2D(degradedPoints, gridSize=44, kMax=11)
           angleHist = computeAngleHistogram(degradedPoints, bins=36, maxDist=1.35)
       dirtyGeom = false
  3. If dirtyDraw:
       Render active canvases (HiDPI capped at devicePixelRatio <= 2)
       Update hit-test arrays (hits3D, hits2D) for linked hover/click picking
       dirtyDraw = false
```

- **Time complexity per geometry recompute:**
  - `getSO5Frame`: $O(1)$ (two $5 \times 5$ matrix evaluations + one $5 \times 5$ multiply).
  - `generateCutProject5D`: $O(V \cdot d)$ with $V \le 1300$ and $d \in \{3, 5\}$, plus $O(V_{\text{acc}} \cdot \binom{d}{2})$ for 2-faces.
  - `generateExactPenroseRhombi`: $O(\binom{5}{2} (2g + 1)^2) = O(10 \cdot 11^2) = 1{,}210$ candidate intersections.
  - `computeDiffraction2D`: $O(G^2 M)$ with $G = 44$ and $M \le 320$ ($\approx 6.2 \times 10^5$ trig evaluations, interactive at 60 fps).
  - `computeAngleHistogram`: $O(N^2)$ with $N \le 260$ ($\le 3.4 \times 10^4$ pairs).
- **Determinism:** Stages 0–4 are 100% deterministic. Stage 5's `degradePoints` is deterministic (`mulberry32(1337)`), while clicking **New Secret Angle** uses `Math.random()` (`src/ui/controls.js`).

---

## 8. Discrepancy Audit vs. Scratchpads (`idea.md`, `arch.md`, `plan.md`)

To keep the historical scratchpads honest alongside the shipped implementation, the following divergences between design notes and actual code are documented explicitly:

1. **Exact P3 Penrose generation vs. BFS decagon filter (`plan.md` §3.2 vs. `src/math/cutProject.js`):**
   - `plan.md` proposed filtering BFS-accepted 2-faces against the projected unit-cube decagon $\pi_\perp([0,1]^5)$.
   - The implementation separates the two: `generateCutProject5D` uses a circular disk window $r_\perp \le w$ for the 3D shadow and general intermediate slices, while `generateExactPenroseRhombi` generates exact P3 rhombi via de Bruijn's dual pentagrid. Consequently, when **Exact P3 Penrose dual tiles** is enabled (Stages 3–4), dragging **Window radius $w$** updates the 3D shadow (`lattice`) rather than trimming the pentagrid rhombi, and the decagon outline in `windowInset.js` is a fixed-radius visual reference (`decR = Math.sqrt(2/5) * 1.62 * scale`).
2. **Numerical Jacobi vs. analytic Schur blocks (`plan.md` §3.1 vs. `src/math/so5.js`):**
   - `plan.md` described precomputing $\log(M_{\text{Penrose}})$ analytically; `so5.js` computes the two orthogonal 2-planes numerically at module load via a 40-sweep symmetric Jacobi eigensolver on $\frac{1}{2}(M + M^T)$ (`jacobiSymmetric5`).
3. **Two vs. three ordinary 3D rotation sliders (`idea.md` / `plan.md` §3.1 vs. `index.html` / `src/main.js`):**
   - The design notes mention three ordinary 3D rotational DOFs; the UI exposes `Tilt X` (`rotX`) and `Tilt Y` (`rotY`) with `rotZ = 0`, while the 3D viewport's `OrbitCamera3D` provides full interactive yaw/pitch/zoom viewing.
4. **Fixed slice offset $\gamma$ (`plan.md` §5 vs. `index.html`):**
   - `plan.md` listed a slice-offset $\gamma$ slider in the control dock; the live app keeps `DEFAULT_PENROSE_GAMMA` fixed in code.
5. **Stage 0 strip offset visualization (`src/math/cutProject.js` vs. `src/viz/ladder1d.js`):**
   - `generateCutProject1D` shifts $x_\perp$ by `offset = 0.12` to prevent lattice points from landing exactly on the strip boundary, while `renderLadder1D` draws the translucent amber strip centered on the origin without that $0.12$ perpendicular shift.
6. **Stage 4 unshifted $x$-only algebraic coordinates (`src/math/algebra.js`):**
   - `computeAlgebraicCoords(n)` evaluates the unshifted $x$-component $a + b\sqrt{5}$ of $n \in \mathbb{Z}^5$ (not subtracting $\gamma$), and omits the $y$-component because $\sin(2\pi k/5)$ lies in the degree-4 cyclotomic field $\mathbb{Q}(\zeta_5)$ rather than $\mathbb{Q}(\sqrt{5})$.
7. **Stage 5 noise distribution & recovery scope (`index.html` / `idea.md` vs. `src/math/recovery.js`):**
   - The UI tooltip for `Noise jitter σ` calls it *"Gaussian noise amplitude"*, whereas `degradePoints` adds triangular noise $(U_1 + U_2 - 1)\sigma$ *on top of* grid quantization (`quantStep`) and 30% dropout.
   - `idea.md` envisioned automated lattice-reconstruction algorithms; `recovery.js` instead provides two interactive diagnostic probes (2D diffraction $S(k)$ and pair-difference angular histogram) for visual inspection of recoverability.
8. **UI shell & `arch.md`:**
   - `arch.md` (`static, interactive site: html+es6`) matches the implementation exactly. `plan.md` §5 sketched a top horizontal stepper and static side dock; the shipped app uses the standardized floating HUD + tabbed `.exp-settings-popup` (`Projection`, `Visuals`, `Analysis`, `About`).
