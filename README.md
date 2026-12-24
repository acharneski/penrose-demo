# Penrose via Dimensional Projection

> *Penrose isn't disorder. It's a cube viewed from somewhere you can't look.*

An interactive six-stage lab showing how an ordinary 3D cubic lattice reveals itself as the shadow of a 5D hypercubic grid ($\mathbb{Z}^5$) — and how rotating that grid along two hidden directions ($\theta_4, \theta_5$) through $SO(5)$ transforms a familiar periodic slice into an exact **P3 Penrose tiling**, a live $\mathbb{Q}(\sqrt{5})$ Galois-conjugate mirror, and an inverse-problem diffraction sandbox.

---

## What You're Seeing (Quick Visual Guide)

- **3D Lattice Shadow (`Q₃`, left viewport):** A 3D shadow of $\mathbb{Z}^5$ intersected by a translucent **glowing gold cutting slab** ($|z| \le \tau$). Points and edges inside the slab turn gold; points outside stay muted gray. Five colored arrows (`e₁`–`e₅`) and a bottom-left bar legend track each axis's visible 3D length (hidden axes read `ghost`).
- **2D Projected Slice (`E∥`, top-right viewport):** The flattened points, edges, and 2-faces caught by the slab. At the Penrose orientation, exact P3 tiles render as **teal thick ($72^\circ$)** and **amber thin ($36^\circ$)** rhombi alongside a bottom-left **2D basis shadows** rosette.
- **Persistent Landmarks:** Nine permanently colored $\mathbb{Z}^5$ vertices (`0`, `e₁…e₅`, `e₁+e₂`, `e₁+e₄`, `e₂+e₅`) stay continuously visible across all views so you can track the *same* integer points as the cube deforms into Penrose.
- **Perpendicular / Spectral Inset (bottom-right viewport):** Shows the internal acceptance window $E_\perp$ (Stages 1–3), the Galois-conjugate plot $(a+b\sqrt{5}, a-b\sqrt{5})$ (Stage 4), or the live 2D diffraction pattern $S(k)$ and pair-vector angular histogram (Stage 5).
- **Stage 0 Warmup (`1D ← 2D`):** Before 3D/5D, a single split canvas slices a 2D square grid $\mathbb{Z}^2$ with a tilted strip to produce a flattened 1D interval sequence (`L`/`S` Fibonacci word).

---

## Try These First (3 Signature Recipes)

| Recipe | Where & Settings | What to Watch For |
| :--- | :--- | :--- |
| **1. Golden vs. Periodic 1D Cut** | **Stage 0 (`Line & Grid`)** → Click **`Rational 1/2`**, then click **`Golden 1/φ`** (`m = 0.6180`, `Strip half-width = 0.69`) | The bottom 1D bar switches from a repeating periodic pattern to the aperiodic Fibonacci sequence of Long (teal) and Short (amber) intervals with $L/S \approx 1.618$. |
| **2. Cube $\to$ Penrose Impossible Glide** | **Stage 2 (`Impossible Rotations`)** or **Stage 3 (`Penrose Emerges`)** → Press **`Space`** (or click **`Back to Cube`** then **`Glide to Penrose`**) | Ghost axes `e₄` (amber) and `e₅` (rose) grow out of the origin as $(\theta_4, \theta_5)$ glides from `(0, 0)` to `(1, 1)`, unfolding the 2D basis rosette into a 5-pointed star and forming exact thick/thin P3 rhombi. |
| **3. Break & Recover Hidden 5D Order** | **Stage 5 (`Hide Orientation`)** → Open **`Settings → Analysis`** → Step `Mode` from `Exact` → `Quantized Grid` → `Noisy + Partial Dropout`, then click **`Reveal Hidden Lattice`** | Sharp 10-fold Bragg spots and 5 angular histogram peaks survive tight windowing, distort under coarse grid snapping ($\Delta$), and wash out under strong jitter ($\sigma$). |

---

## How It Works (Intuition & Core Math)

Ordinary 2D and 3D periodic crystals cannot have fivefold rotational symmetry, yet a 5D hypercubic lattice $\mathbb{Z}^5$ has five equivalent orthogonal axes $e_1, \dots, e_5$. This lab connects the ordinary 3D cube ($M(0, 0) = I_5$) to the canonical 5-fold Penrose frame ($M(1, 1) = M_{\text{Penrose}} \in SO(5)$) along a smooth, distortion-free two-parameter geodesic in $SO(5)$:

$$
M(\theta_4, \theta_5) = \exp(\theta_4 \alpha_1 B_1)\,\exp(\theta_5 \alpha_2 B_2), \qquad (x, y, z, u, v)^T = M(\theta_4, \theta_5)\,(n - \gamma).
$$

Here $(x, y) \in E_\parallel$ is the 2D physical plane, $z$ is the height relative to the 3D cutting slab ($|z| \le \tau$), and $(u, v) \in E_\perp$ is the hidden perpendicular (phason) space. Keeping only lattice points whose perpendicular coordinates fall inside a bounded acceptance window — and projecting their 2-faces flat onto $E_\parallel$ — produces an aperiodic P3 Penrose tiling from purely periodic 5D integer adjacency.

At $(\theta_4, \theta_5) = (1, 1)$, the physical $x$-coordinate and hidden perpendicular $u$-coordinate of any $n \in \mathbb{Z}^5$ are exact **Galois conjugates** in $\mathbb{Q}(\sqrt{5})$:

$$
x_{\text{raw}}(n) = a + b\sqrt{5} \;\xleftrightarrow{\;\sqrt{5}\,\mapsto\,-\sqrt{5}\;}\; x_{\text{raw}}^\star(n) = a - b\sqrt{5}.
$$

For an intuitive walkthrough, visual/control decoders, and 5 hands-on browser labs, read the [Background & Learning Guide](./docs/education/01-background.md). For exact $SO(5)$ derivations, de Bruijn pentagrid equations, parameter defaults, and a code-vs.-notes discrepancy audit, see [Algorithm & Math](./docs/algorithm-and-math.md).

---

## Documentation & Exploration Map

| Resource | Purpose |
| :--- | :--- |
| [Background & Learning Guide](./docs/education/01-background.md) | Intuition, Visual Vocabulary, Control Panel Decoder, and 5 Predict → Observe → Explain browser labs |
| [Algorithm & Mathematical Formulation](./docs/algorithm-and-math.md) | Code-grounded $SO(5)$ engine, cut-and-project & pentagrid math, full parameter table, and Discrepancy Audit |
| [Narrated Demo Video Series](./demo/series/index.html) | 5-episode narrated walkthroughs covering Stage 0 through Stage 5 |
| [Mathematical Glossary](../../glossary/index.html) | Site-wide reference for quasicrystals, cut-and-project, $SO(5)$, Galois conjugation, and diffraction |

### Historical Design Scratchpads (Preserved for Provenance)

These original brainstorming and planning notes are preserved as historical artifacts (see the Discrepancy Audit in [docs/algorithm-and-math.md](./docs/algorithm-and-math.md) for where the shipped code evolved beyond them):

- [idea.md](./idea.md) — Original pedagogical concept notes ("impossible rotations" and $\mathbb{Q}(\sqrt{5})$ reveal).
- [plan.md](./plan.md) — Early implementation plan and milestone checklist.
- [arch.md](./arch.md) — Architecture note (`static, interactive site: html+es6`).

---

## Running Locally

`penrose-demo` is a zero-build static ES6 web application. Serve the `Math/` root directory over HTTP so shared stylesheets and `js/experiment-ui.js` resolve cleanly:

```bash
cd /path/to/Math
python3 -m http.server 8000
# Open http://localhost:8000/experiments/penrose-demo/index.html
```

To run the static sanity check inside the experiment folder:

```bash
./validate.sh
```
