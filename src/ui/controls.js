// UI control bindings, stage stepper, algebraic inspector updates, and keyboard shortcuts.

import { computeAlgebraicCoords } from '../math/algebra.js';
import { PHI } from '../math/cutProject.js';
import { STAGES } from './stages.js';

export function initControls(app) {
  const els = {
    stepper: document.getElementById('stage-stepper'),
    stageBadge: document.getElementById('stage-badge'),
    stageTitle: document.getElementById('stage-title'),
    stageNarrative: document.getElementById('stage-narrative'),
    btnPrev: document.getElementById('btn-prev-stage'),
    btnNext: document.getElementById('btn-next-stage'),
    chkFreeExplore: document.getElementById('chk-free-explore'),

    // Control groups
    grpLadder: document.getElementById('ctrl-ladder1d'),
    grpRot3d: document.getElementById('ctrl-rot3d'),
    grpExtra: document.getElementById('ctrl-extra-dims'),
    grpSlab: document.getElementById('ctrl-slab'),
    grpWindow: document.getElementById('ctrl-window'),
    grpDisplay: document.getElementById('ctrl-display'),
    grpRecovery: document.getElementById('ctrl-recovery'),
    grpAlgebra: document.getElementById('algebra-inspector'),

    // Stage 0 controls
    sliderSlope1D: document.getElementById('slider-slope1d'),
    valSlope1D: document.getElementById('val-slope1d'),
    sliderStrip1D: document.getElementById('slider-strip1d'),
    valStrip1D: document.getElementById('val-strip1d'),
    btnSlopeGolden: document.getElementById('btn-slope-golden'),
    btnSlopeRational: document.getElementById('btn-slope-rational'),

    // 3D & 5D controls
    sliderRotX: document.getElementById('slider-rotx'),
    valRotX: document.getElementById('val-rotx'),
    sliderRotY: document.getElementById('slider-roty'),
    valRotY: document.getElementById('val-roty'),
    sliderTheta4: document.getElementById('slider-theta4'),
    valTheta4: document.getElementById('val-theta4'),
    sliderTheta5: document.getElementById('slider-theta5'),
    valTheta5: document.getElementById('val-theta5'),
    btnGlidePenrose: document.getElementById('btn-glide-penrose'),
    btnResetCube: document.getElementById('btn-reset-cube'),

    // Slab & Window controls
    sliderSlab: document.getElementById('slider-slab'),
    valSlab: document.getElementById('val-slab'),
    sliderWindow: document.getElementById('slider-window'),
    valWindow: document.getElementById('val-window'),

    // Display toggles
    chkSlab: document.getElementById('chk-slab'),
    chkRhombi: document.getElementById('chk-rhombi'),
    chkGhost: document.getElementById('chk-ghost'),
    chkLandmarks: document.getElementById('chk-landmarks'),
    chkExactPenrose: document.getElementById('chk-exact-penrose'),

    // Stage 5 Recovery controls
    selectDegrade: document.getElementById('select-degrade'),
    sliderQuant: document.getElementById('slider-quant'),
    valQuant: document.getElementById('val-quant'),
    sliderNoise: document.getElementById('slider-noise'),
    valNoise: document.getElementById('val-noise'),
    btnRandomSecret: document.getElementById('btn-random-secret'),
    btnRevealVeil: document.getElementById('btn-reveal-veil'),
    secretReadout: document.getElementById('secret-readout'),

    // Algebraic inspector readouts
    algZ5: document.getElementById('alg-z5'),
    algPhys: document.getElementById('alg-phys'),
    algConj: document.getElementById('alg-conj'),
    algNorm: document.getElementById('alg-norm'),
    algTableBody: document.getElementById('alg-table-body'),
  };

  // Build stage stepper buttons
  els.stepper.innerHTML = '';
  STAGES.forEach((st) => {
    const btn = document.createElement('button');
    btn.className = 'step-pill';
    btn.dataset.stage = st.id;
    btn.innerHTML = `<span class="step-num">${st.id}</span><span class="step-name">${st.shortTitle}</span>`;
    btn.addEventListener('click', () => app.goToStage(st.id));
    els.stepper.appendChild(btn);
  });

  // Navigation buttons
  els.btnPrev.addEventListener('click', () => app.goToStage(Math.max(0, app.state.stage - 1)));
  els.btnNext.addEventListener('click', () =>
    app.goToStage(Math.min(STAGES.length - 1, app.state.stage + 1))
  );
  els.chkFreeExplore.addEventListener('change', (e) => {
    app.state.freeExplore = e.target.checked;
    syncUI();
    app.requestRender();
  });

  // Stage 0 sliders & presets
  els.sliderSlope1D.addEventListener('input', (e) => {
    app.state.slope1D = parseFloat(e.target.value);
    syncUI();
    app.requestRender();
  });
  els.sliderStrip1D.addEventListener('input', (e) => {
    app.state.strip1D = parseFloat(e.target.value);
    syncUI();
    app.requestRender();
  });
  els.btnSlopeGolden.addEventListener('click', () => {
    app.state.slope1D = 1 / PHI;
    syncUI();
    app.requestRender();
  });
  els.btnSlopeRational.addEventListener('click', () => {
    app.state.slope1D = 0.5;
    syncUI();
    app.requestRender();
  });

  // 3D rotation sliders
  els.sliderRotX.addEventListener('input', (e) => {
    app.state.rotX = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });
  els.sliderRotY.addEventListener('input', (e) => {
    app.state.rotY = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });

  // Extra-dimensional rotation sliders (theta4, theta5)
  els.sliderTheta4.addEventListener('input', (e) => {
    app.cancelAnimation();
    app.state.theta4 = parseFloat(e.target.value);
    app.state.includeExtraDims = true;
    syncUI();
    app.requestRender(true);
  });
  els.sliderTheta5.addEventListener('input', (e) => {
    app.cancelAnimation();
    app.state.theta5 = parseFloat(e.target.value);
    app.state.includeExtraDims = true;
    syncUI();
    app.requestRender(true);
  });
  els.btnGlidePenrose.addEventListener('click', () => app.animateThetaTo(1, 1, 1400));
  els.btnResetCube.addEventListener('click', () => app.animateThetaTo(0, 0, 1000));

  // Slab & Window sliders
  els.sliderSlab.addEventListener('input', (e) => {
    app.state.slabHalfThickness = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });
  els.sliderWindow.addEventListener('input', (e) => {
    app.state.windowRadius = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });

  // Display checkboxes
  els.chkSlab.addEventListener('change', (e) => {
    app.state.showSlab = e.target.checked;
    app.requestRender();
  });
  els.chkRhombi.addEventListener('change', (e) => {
    app.state.showRhombi = e.target.checked;
    app.requestRender();
  });
  els.chkGhost.addEventListener('change', (e) => {
    app.state.showGhostAxes = e.target.checked;
    app.requestRender();
  });
  els.chkLandmarks.addEventListener('change', (e) => {
    app.state.showLandmarks = e.target.checked;
    app.requestRender();
  });
  els.chkExactPenrose.addEventListener('change', (e) => {
    app.state.usePenroseRhombi = e.target.checked;
    app.requestRender(true);
  });

  // Stage 5 Recovery controls
  els.selectDegrade.addEventListener('change', (e) => {
    app.state.degradeMode = e.target.value;
    syncUI();
    app.requestRender(true);
  });
  els.sliderQuant.addEventListener('input', (e) => {
    app.state.quantStep = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });
  els.sliderNoise.addEventListener('input', (e) => {
    app.state.noiseAmp = parseFloat(e.target.value);
    syncUI();
    app.requestRender(true);
  });
  els.btnRandomSecret.addEventListener('click', () => {
    // Pick either Penrose, cubic, or random intermediate hidden orientation
    const presets = [
      [1.0, 1.0, 'Penrose 5-fold'],
      [0.0, 0.0, 'Cubic 4-fold'],
      [0.55, 0.25, 'Mixed quasiperiodic'],
      [0.85, 0.95, 'Near-Penrose'],
      [Math.random(), Math.random(), 'Random SO(5)'],
    ];
    const pick = presets[Math.floor(Math.random() * presets.length)];
    app.state.theta4 = Number(pick[0].toFixed(2));
    app.state.theta5 = Number(pick[1].toFixed(2));
    app.state.secretLabel = pick[2];
    app.state.veiled = true;
    syncUI();
    app.requestRender(true);
  });
  els.btnRevealVeil.addEventListener('click', () => {
    app.state.veiled = !app.state.veiled;
    syncUI();
    app.requestRender();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight') app.goToStage(Math.min(STAGES.length - 1, app.state.stage + 1));
    else if (e.key === 'ArrowLeft') app.goToStage(Math.max(0, app.state.stage - 1));
    else if (e.key === ' ') {
      e.preventDefault();
      if (app.state.stage === 2 || app.state.stage === 3) {
        const target = app.state.theta4 > 0.5 && app.state.theta5 > 0.5 ? 0 : 1;
        app.animateThetaTo(target, target, 1300);
      }
    }
  });

  function setVisible(el, show) {
    if (!el) return;
    el.classList.toggle('hidden', !show);
  }

  function syncUI() {
    const s = app.state;
    const st = STAGES[s.stage];
    const free = s.freeExplore;

    // Stepper active pill
    els.stepper.querySelectorAll('.step-pill').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.stage) === s.stage);
    });

    els.stageBadge.textContent = st.dimBadge;
    els.stageTitle.textContent = st.title;
    els.stageNarrative.textContent = st.narrative;
    els.btnPrev.disabled = s.stage === 0;
    els.btnNext.disabled = s.stage === STAGES.length - 1;

    // Control group visibility
    setVisible(els.grpLadder, !!st.controls.ladder1d);
    setVisible(els.grpRot3d, free || !!st.controls.rot3d);
    setVisible(els.grpExtra, free || !!st.controls.extraDims);
    setVisible(els.grpSlab, free || !!st.controls.slab);
    setVisible(els.grpWindow, free || !!st.controls.window);
    setVisible(els.grpDisplay, free || !!st.controls.display);
    setVisible(els.grpRecovery, !!st.controls.recovery);
    setVisible(els.grpAlgebra, !!st.controls.algebra);

    // Sync slider values & readouts
    els.sliderSlope1D.value = s.slope1D;
    els.valSlope1D.textContent = s.slope1D.toFixed(4);
    els.sliderStrip1D.value = s.strip1D;
    els.valStrip1D.textContent = s.strip1D.toFixed(2);

    els.sliderRotX.value = s.rotX;
    els.valRotX.textContent = `${Math.round((s.rotX * 180) / Math.PI)}°`;
    els.sliderRotY.value = s.rotY;
    els.valRotY.textContent = `${Math.round((s.rotY * 180) / Math.PI)}°`;

    els.sliderTheta4.value = s.theta4;
    els.valTheta4.textContent = s.theta4.toFixed(2);
    els.sliderTheta5.value = s.theta5;
    els.valTheta5.textContent = s.theta5.toFixed(2);

    els.sliderSlab.value = s.slabHalfThickness;
    els.valSlab.textContent = s.slabHalfThickness.toFixed(2);
    els.sliderWindow.value = s.windowRadius;
    els.valWindow.textContent = s.windowRadius.toFixed(2);

    els.chkSlab.checked = s.showSlab;
    els.chkRhombi.checked = s.showRhombi;
    els.chkGhost.checked = s.showGhostAxes;
    els.chkLandmarks.checked = s.showLandmarks;
    els.chkExactPenrose.checked = s.usePenroseRhombi;

    els.selectDegrade.value = s.degradeMode;
    els.sliderQuant.value = s.quantStep;
    els.valQuant.textContent = s.quantStep.toFixed(2);
    els.sliderNoise.value = s.noiseAmp;
    els.valNoise.textContent = s.noiseAmp.toFixed(2);
    els.btnRevealVeil.textContent = s.veiled ? 'Reveal Hidden Lattice' : 'Veil 3D Lattice';
    els.secretReadout.textContent = s.veiled
      ? 'Hidden: (θ₄, θ₅) = (?, ?)'
      : `Revealed: (θ₄, θ₅) = (${s.theta4.toFixed(2)}, ${s.theta5.toFixed(2)}) · ${s.secretLabel || 'SO(5) frame'}`;
  }

  function updateAlgebraInspector(pt, sampleVerts = []) {
    if (!els.grpAlgebra) return;
    if (pt && pt.n) {
      const alg = computeAlgebraicCoords(pt.n);
      els.algZ5.textContent = `(${pt.n.join(', ')})`;
      els.algPhys.textContent = `${alg.physLabel}  ≈ ${alg.xRawPhys.toFixed(4)}`;
      els.algConj.textContent = `${alg.conjLabel}  ≈ ${alg.xRawConj.toFixed(4)}`;
      els.algNorm.textContent = `${alg.normQ.toFixed(3)}`;
    } else {
      els.algZ5.textContent = 'Hover or click a vertex';
      els.algPhys.textContent = 'a + b√5';
      els.algConj.textContent = 'a − b√5';
      els.algNorm.textContent = 'a² − 5b²';
    }

    // Populate compact sample table of vertices if empty or stage changed
    if (sampleVerts.length && els.algTableBody) {
      const rows = sampleVerts.slice(0, 7);
      els.algTableBody.innerHTML = '';
      for (const v of rows) {
        const alg = computeAlgebraicCoords(v.n);
        const tr = document.createElement('tr');
        if (pt && v.key === pt.key) tr.classList.add('selected-row');
        tr.innerHTML = `
          <td>(${v.n.join(',')})</td>
          <td class="mono-teal">${alg.physLabel}</td>
          <td class="mono-amber">${alg.conjLabel}</td>
        `;
        tr.addEventListener('mouseenter', () => app.setHoveredVertex(v));
        tr.addEventListener('click', () => app.setSelectedVertex(v));
        els.algTableBody.appendChild(tr);
      }
    }
  }

  return { syncUI, updateAlgebraInspector };
}
