// Main application controller: state store, geometry caching, animation loop,
// linked hover/selection across 3D, 2D, E_perp, and Q(sqrt(5)) views.

import {
  DEFAULT_PENROSE_GAMMA,
  PHI,
  generateCutProject1D,
  generateCutProject5D,
  generateExactPenroseRhombi,
} from './math/cutProject.js';
import { computeAngleHistogram, computeDiffraction2D, degradePoints } from './math/recovery.js';
import { applyVisible3DRotation, getSO5Frame } from './math/so5.js';
import { lerp, mat3FromEuler, smoothstep } from './math/vec.js';
import { initControls } from './ui/controls.js';
import { STAGES } from './ui/stages.js';
import { OrbitCamera3D } from './viz/camera3d.js';
import { render2DSlice } from './viz/canvas2d.js';
import { render3DShadow } from './viz/canvas3d.js';
import { renderLadder1D } from './viz/ladder1d.js';
import { renderPerpWindow, renderRecoverySpectrum } from './viz/windowInset.js';

const app = {
  state: {
    stage: 1, // Start directly on Stage 1 (Ordinary Cube) or let user click Stage 0 warmup
    freeExplore: false,

    // Stage 0 (1D <- 2D)
    slope1D: 1 / PHI,
    strip1D: 0.69,

    // Stages 1-5 (5D -> 3D -> 2D)
    theta4: 0,
    theta5: 0,
    rotX: 0,
    rotY: 0,
    slabHalfThickness: 0.55,
    windowRadius: 1.05,
    includeExtraDims: false,
    usePenroseRhombi: false,

    showSlab: true,
    showEdges: true,
    showRhombi: true,
    showGhostAxes: true,
    showLandmarks: true,
    windowMode: 'perp', // 'perp' | 'galois' | 'spectrum'

    // Stage 5 Recovery
    veiled: false,
    degradeMode: 'exact',
    quantStep: 0.22,
    noiseAmp: 0.14,
    dropoutRate: 0.3,
    secretLabel: 'Penrose 5-fold',

    // Linked hover & selection
    hoveredKey: null,
    selectedKey: null,
    activeVertex: null,
  },

  cache: {
    M5: null,
    lattice: null,
    penroseData: null,
    ladderData: null,
    degradedPoints: null,
    diffraction: null,
    angleHist: null,
    hits3D: [],
    hits2D: [],
  },

  dirtyGeom: true,
  dirtyDraw: true,
  anim: null,

  camera: new OrbitCamera3D({ yaw: 0.64, pitch: 0.42, distance: 9.0 }),
  ui: null,

  els: {},

  init() {
    this.els = {
      viewLadder: document.getElementById('view-ladder1d'),
      viewSplit: document.getElementById('view-split'),
      canvasLadder: document.getElementById('canvas-ladder1d'),
      canvas3D: document.getElementById('canvas-3d'),
      canvas2D: document.getElementById('canvas-2d'),
      canvasInset: document.getElementById('canvas-inset'),
      label3D: document.getElementById('label-3d'),
      label2D: document.getElementById('label-2d'),
      labelInset: document.getElementById('label-inset'),
    };

    this.ui = initControls(this);

    // 3D camera drag/zoom
    this.camera.attachPointerControls(this.els.canvas3D, () => {
      this.requestRender(false);
    });

    // Linked hover & click picking on 2D and 3D canvases
    this.attachPicking(this.els.canvas2D, () => this.cache.hits2D);
    this.attachPicking(this.els.canvas3D, () => this.cache.hits3D);

    window.addEventListener('resize', () => this.requestRender(false));

    this.goToStage(1);
    requestAnimationFrame((t) => this.loop(t));
  },

  attachPicking(canvas, getHits) {
    const findNearest = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = null;
      let bestD2 = 16 * 16;
      for (const h of getHits()) {
        const dx = h.sx - mx;
        const dy = h.sy - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = h.pt;
        }
      }
      return best;
    };

    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons !== 0) return;
      const hit = findNearest(e);
      const nextKey = hit ? hit.key : null;
      if (nextKey !== this.state.hoveredKey) {
        this.state.hoveredKey = nextKey;
        if (hit) this.state.activeVertex = hit;
        else if (!this.state.selectedKey) this.state.activeVertex = null;
        this.updateInspector();
        this.requestRender(false);
      }
    });

    canvas.addEventListener('click', (e) => {
      const hit = findNearest(e);
      if (hit) {
        this.state.selectedKey = hit.key;
        this.state.activeVertex = hit;
      } else {
        this.state.selectedKey = null;
        this.state.activeVertex = null;
      }
      this.updateInspector();
      this.requestRender(false);
    });
  },

  setHoveredVertex(v) {
    this.state.hoveredKey = v ? v.key : null;
    this.state.activeVertex = v;
    this.updateInspector();
    this.requestRender(false);
  },

  setSelectedVertex(v) {
    this.state.selectedKey = v ? v.key : null;
    this.state.activeVertex = v;
    this.updateInspector();
    this.requestRender(false);
  },

  updateInspector() {
    if (this.state.stage !== 4) return;
    const verts = this.cache.penroseData ? this.cache.penroseData.vertices : [];
    const target = this.state.activeVertex || (verts.length ? verts[0] : null);
    this.ui.updateAlgebraInspector(target, verts);
  },

  goToStage(id) {
    this.cancelAnimation();
    const st = STAGES[id];
    if (!st) return;

    const prevTheta4 = this.state.theta4;
    const prevTheta5 = this.state.theta5;
    const prevStage = this.state.stage;

    this.state.stage = id;
    Object.assign(this.state, st.defaults);

    // Smoothly animate theta4/theta5 when stepping between stages 1, 2, 3
    if (
      st.layout !== 'ladder1d' &&
      prevStage >= 1 &&
      prevStage <= 3 &&
      id >= 1 &&
      id <= 3 &&
      (Math.abs(prevTheta4 - st.defaults.theta4) > 0.01 ||
        Math.abs(prevTheta5 - st.defaults.theta5) > 0.01)
    ) {
      this.state.theta4 = prevTheta4;
      this.state.theta5 = prevTheta5;
      this.animateThetaTo(st.defaults.theta4, st.defaults.theta5, 950);
    }

    // Toggle Stage 0 vs Split layout
    const isLadder = st.layout === 'ladder1d';
    this.els.viewLadder.classList.toggle('hidden', !isLadder);
    this.els.viewSplit.classList.toggle('hidden', isLadder);

    // Update viewport headers
    if (id === 1) {
      this.els.label3D.textContent = '3D Lattice ℤ³ + Cutting Slab';
      this.els.label2D.textContent = '2D Projected Slice';
      this.els.labelInset.textContent = 'Perpendicular Space E⊥';
    } else if (id === 2) {
      this.els.label3D.textContent = '3D Shadow Q₃ of ℤ⁵ (Ghost Axes e₄, e₅)';
      this.els.label2D.textContent = '2D Projected Slice Q₂';
      this.els.labelInset.textContent = 'Internal Window E⊥ (u, v)';
    } else if (id === 3) {
      this.els.label3D.textContent = '3D Shadow Q₃ at Penrose Orientation';
      this.els.label2D.textContent = '2D Penrose P3 Rhomb Tiling';
      this.els.labelInset.textContent = 'Decagonal Acceptance Window E⊥';
    } else if (id === 4) {
      this.els.label3D.textContent = '3D Shadow Q₃ (Linked Selection)';
      this.els.label2D.textContent = '2D Penrose Plane (x = a + b√5)';
      this.els.labelInset.textContent = 'Galois-Conjugate Plot (a+b√5, a−b√5)';
    } else if (id === 5) {
      this.els.label3D.textContent = 'Hidden 3D Parent Shadow';
      this.els.label2D.textContent = 'Observed 2D Point Cloud';
      this.els.labelInset.textContent = 'Recovery Probe: 2D Diffraction & Pair Angles';
    }

    this.ui.syncUI();
    this.requestRender(true);
  },

  animateThetaTo(target4, target5, duration = 1200) {
    this.state.includeExtraDims = true;
    this.anim = {
      startTime: performance.now(),
      duration,
      from4: this.state.theta4,
      from5: this.state.theta5,
      to4: target4,
      to5: target5,
    };
  },

  cancelAnimation() {
    this.anim = null;
  },

  requestRender(recomputeGeom = false) {
    if (recomputeGeom) this.dirtyGeom = true;
    this.dirtyDraw = true;
  },

  recomputeGeometry() {
    const s = this.state;

    if (s.stage === 0) {
      this.cache.ladderData = generateCutProject1D({
        slope: s.slope1D,
        stripHalfWidth: s.strip1D,
        range: 7,
      });
      this.dirtyGeom = false;
      return;
    }

    const baseM5 = getSO5Frame(s.theta4, s.theta5);
    const R3 = mat3FromEuler(s.rotX, s.rotY, 0);
    const M5 = applyVisible3DRotation(baseM5, R3);
    this.cache.M5 = M5;

    const nearCube = Math.abs(s.theta4) < 0.01 && Math.abs(s.theta5) < 0.01;
    const includeExtra = s.includeExtraDims && !nearCube;

    this.cache.lattice = generateCutProject5D({
      M5,
      gamma: DEFAULT_PENROSE_GAMMA,
      physRadius: 3.1,
      zRadius: 2.5,
      slabHalfThickness: s.slabHalfThickness,
      windowRadius: s.windowRadius,
      maxNodes: 1300,
      includeExtraDims: includeExtra,
    });

    // Generate exact P3 Penrose rhombi when requested (or in stages 3 & 4)
    const nearPenrose = Math.hypot(s.theta4 - 1, s.theta5 - 1) < 0.12;
    if (s.usePenroseRhombi || (s.stage === 3 && nearPenrose) || s.stage === 4) {
      this.cache.penroseData = generateExactPenroseRhombi({
        M5,
        gamma: DEFAULT_PENROSE_GAMMA,
        gridRange: 5,
        physRadius: 3.9,
      });
    } else {
      this.cache.penroseData = null;
    }

    // Stage 5: degrade points and compute diffraction + angle histogram
    if (s.stage === 5) {
      const sourcePts = this.cache.lattice.acceptedNodes;
      const degraded = degradePoints(sourcePts, {
        mode: s.degradeMode,
        quantStep: s.quantStep,
        noiseAmp: s.noiseAmp,
        dropoutRate: s.dropoutRate,
      });
      this.cache.degradedPoints = degraded;
      this.cache.diffraction = computeDiffraction2D(degraded, { gridSize: 44, kMax: 11 });
      this.cache.angleHist = computeAngleHistogram(degraded, { bins: 36, maxDist: 1.35 });
    } else {
      this.cache.degradedPoints = null;
    }

    if (s.stage === 4) {
      this.updateInspector();
    }

    this.dirtyGeom = false;
  },

  draw() {
    const s = this.state;

    if (s.stage === 0) {
      renderLadder1D(this.els.canvasLadder, this.cache.ladderData, {
        stripHalfWidth: s.strip1D,
        slope: s.slope1D,
      });
      return;
    }

    const res3D = render3DShadow(this.els.canvas3D, this.camera, {
      lattice: this.cache.lattice,
      M5: this.cache.M5,
      slabHalfThickness: s.slabHalfThickness,
      showSlab: s.showSlab,
      showEdges: s.showEdges,
      showGhostAxes: s.showGhostAxes,
      showLandmarks: s.showLandmarks,
      hoveredKey: s.hoveredKey,
      selectedKey: s.selectedKey,
      veiled: s.veiled,
    });
    this.cache.hits3D = res3D.hitNodes;

    const usePenrose = !!(this.cache.penroseData && s.usePenroseRhombi);
    const res2D = render2DSlice(this.els.canvas2D, {
      lattice: this.cache.lattice,
      penroseData: this.cache.penroseData,
      M5: this.cache.M5,
      usePenroseRhombi: usePenrose,
      showRhombi: s.showRhombi,
      showEdges: s.showEdges,
      showLandmarks: s.showLandmarks,
      showBasisRosette: s.stage !== 5,
      hoveredKey: s.hoveredKey,
      selectedKey: s.selectedKey,
      degradedPoints: s.stage === 5 ? this.cache.degradedPoints : null,
      quantGridStep:
        s.stage === 5 && (s.degradeMode === 'quantized' || s.degradeMode === 'noisy')
          ? s.quantStep
          : null,
    });
    this.cache.hits2D = res2D.hitNodes;

    if (s.stage === 5) {
      renderRecoverySpectrum(this.els.canvasInset, {
        diffraction: this.cache.diffraction,
        angleHist: this.cache.angleHist,
      });
    } else {
      renderPerpWindow(this.els.canvasInset, {
        lattice: this.cache.lattice,
        penroseData: this.cache.penroseData,
        usePenroseRhombi: usePenrose,
        windowRadius: s.windowRadius,
        hoveredKey: s.hoveredKey,
        selectedKey: s.selectedKey,
        mode: s.windowMode,
      });
    }
  },

  loop(now) {
    if (this.anim) {
      const t = (now - this.anim.startTime) / this.anim.duration;
      const u = smoothstep(t);
      this.state.theta4 = lerp(this.anim.from4, this.anim.to4, u);
      this.state.theta5 = lerp(this.anim.from5, this.anim.to5, u);
      this.dirtyGeom = true;
      this.dirtyDraw = true;
      this.ui.syncUI();
      if (t >= 1) {
        this.state.theta4 = this.anim.to4;
        this.state.theta5 = this.anim.to5;
        this.anim = null;
        this.ui.syncUI();
      }
    }

    if (this.dirtyGeom) {
      this.recomputeGeometry();
    }
    if (this.dirtyDraw) {
      this.draw();
      this.dirtyDraw = false;
    }

    requestAnimationFrame((t) => this.loop(t));
  },
};

window.addEventListener('DOMContentLoaded', () => app.init());
