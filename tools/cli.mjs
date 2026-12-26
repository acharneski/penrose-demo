#!/usr/bin/env node
// Headless CLI for Penrose via Dimensional Projection.
// Usage: node tools/cli.mjs <run|sweep|discover|verify> [options]

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import {
  PHI,
  DEFAULT_PENROSE_GAMMA,
  generateCutProject1D,
  generateCutProject5D,
  generateExactPenroseRhombi,
} from '../src/math/cutProject.js';
import { getSO5Frame, M_PENROSE } from '../src/math/so5.js';
import { computeAlgebraicCoords } from '../src/math/algebra.js';
import {
  degradePoints,
  computeDiffraction2D,
  computeAngleHistogram,
} from '../src/math/recovery.js';
import {
  loadConfigInput,
  loadRecipesFile,
  buildConfigEnvelope,
  buildShareUrl,
} from '../../../scripts/lib/experiment-cli-kit.mjs';

const USAGE = `Penrose via Dimensional Projection CLI

Usage:
  node tools/cli.mjs <subcommand> [options]

Subcommands:
  run        Evaluate a 1D (Stage 0) or 5D (Stages 1-5) cut-and-project configuration
  sweep      Sweep a parameter (theta4, theta5, slope1D, noiseAmp, quantStep, slabHalfThickness)
  discover   Probe all 6 dimensional regimes and output metrics, envelopes, and live URLs
  verify     Check SO(5) orthonormality, golden ratio, Galois conjugation, P3 rhombi, and --recipes

Options:
  --stage <0..5>         Stage index (0=1D, 1=Cube, 2=SO(5), 3=Penrose, 4=Galois, 5=Recovery)
  --config <path|url>    Config JSON file, envelope, or share URL
  --slope1D <num>        1D cutting slope (default 1/phi = 0.6180)
  --strip1D <num>        1D strip half-width (default 0.69)
  --theta4 <num>         SO(5) inclination theta4 in [0..1]
  --theta5 <num>         SO(5) inclination theta5 in [0..1]
  --slab <num>           3D cutting slab half-thickness (default 0.55)
  --window <num>         E_perp window radius (default 1.05)
  --p3                   Use exact de Bruijn pentagrid P3 rhombi
  --degrade <mode>       exact | windowed | quantized | noisy
  --quant <num>          Quantization grid step (default 0.22)
  --noise <num>          Noise jitter amplitude (default 0.14)
  --param <name>         Parameter to sweep
  --values <list>        Comma-separated sweep values
  --recipes <path>       Path to docs/education/recipes.json for verify
  --out <path>           Optional output file path
  --format <fmt>         json | csv (default json)
  --quiet                Suppress progress logs on stderr
  --help, -h             Show this help message
`;

function numOpt(v) {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Expected finite number, got "${v}"`);
  return n;
}

function basisVisibleLengths(M5) {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const l3 = Math.hypot(M5[0][k], M5[1][k], M5[2][k]);
    const l2 = Math.hypot(M5[0][k], M5[1][k]);
    out.push({ dim: k + 1, len3D: Number(l3.toFixed(4)), len2D: Number(l2.toFixed(4)) });
  }
  return out;
}

function orthogonalityError(M) {
  let maxErr = 0;
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      let s = 0;
      for (let k = 0; k < 5; k++) s += M[i][k] * M[j][k];
      const target = i === j ? 1 : 0;
      maxErr = Math.max(maxErr, Math.abs(s - target));
    }
  }
  return maxErr;
}

export function runConfig(opts = {}) {
  const stage = opts.stage ?? 3;
  if (stage === 0) {
    const slope = opts.slope1D ?? 1 / PHI;
    const stripHalfWidth = opts.strip1D ?? 0.69;
    const res = generateCutProject1D({ slope, stripHalfWidth });
    const countL = (res.word.match(/L/g) || []).length;
    const countS = (res.word.match(/S/g) || []).length;
    return {
      stage: 0,
      slope1D: Number(slope.toFixed(4)),
      strip1D: stripHalfWidth,
      acceptedCount: res.accepted.length,
      intervalCount: res.intervals.length,
      countL,
      countS,
      lengthRatio: Number(res.ratio.toFixed(4)),
      wordSample: res.word.slice(0, 24),
    };
  }

  const theta4 = opts.theta4 ?? (stage >= 3 ? 1 : stage === 2 ? 0.5 : 0);
  const theta5 = opts.theta5 ?? (stage >= 3 ? 1 : 0);
  const slabHalfThickness = opts.slabHalfThickness ?? 0.55;
  const windowRadius = opts.windowRadius ?? 1.05;
  const includeExtraDims = opts.includeExtraDims ?? (stage >= 2);
  const usePenroseRhombi = opts.usePenroseRhombi ?? (stage >= 3);
  const degradeMode = opts.degradeMode ?? 'exact';
  const quantStep = opts.quantStep ?? 0.22;
  const noiseAmp = opts.noiseAmp ?? 0.14;

  const M5 = getSO5Frame(theta4, theta5);
  const orthoErr = orthogonalityError(M5);
  const basis = basisVisibleLengths(M5);

  const bfs = generateCutProject5D({
    M5,
    slabHalfThickness,
    windowRadius,
    includeExtraDims,
  });

  let thickCount = 0;
  let thinCount = 0;
  let vertices = bfs.acceptedNodes;
  if (usePenroseRhombi) {
    const p3 = generateExactPenroseRhombi({ M5, gamma: DEFAULT_PENROSE_GAMMA });
    vertices = p3.vertices;
    for (const r of p3.rhombi) {
      if (r.kind === 'thick') thickCount++;
      else thinCount++;
    }
  }

  // Galois conjugation check at Penrose orientation
  let maxGaloisResidual = 0;
  let maxConjBand = 0;
  if (stage === 4 || (theta4 === 1 && theta5 === 1)) {
    const zeroGammaCheck = vertices.slice(0, 60);
    for (const v of zeroGammaCheck) {
      const alg = computeAlgebraicCoords(v.n);
      const exactX = M_PENROSE[0].reduce((acc, m, i) => acc + m * v.n[i], 0);
      const exactU = M_PENROSE[3].reduce((acc, m, i) => acc + m * v.n[i], 0);
      maxGaloisResidual = Math.max(
        maxGaloisResidual,
        Math.abs(alg.xPhys - exactX),
        Math.abs(alg.xConj - exactU),
      );
      maxConjBand = Math.max(maxConjBand, Math.abs(alg.xConj));
    }
  }

  const degraded = degradePoints(vertices, {
    mode: degradeMode,
    quantStep,
    noiseAmp,
  });
  const diff = computeDiffraction2D(degraded, { gridSize: 36, kMax: 12 });
  const hist = computeAngleHistogram(degraded);

  return {
    stage,
    theta4,
    theta5,
    slabHalfThickness,
    windowRadius,
    includeExtraDims,
    usePenroseRhombi,
    degradeMode,
    quantStep,
    noiseAmp,
    orthoErr: Number(orthoErr.toExponential(3)),
    ghostE4Len3D: basis[3].len3D,
    ghostE5Len3D: basis[4].len3D,
    nodes3D: bfs.nodes3D.length,
    accepted2D: vertices.length,
    quads2D: bfs.quads2D.length,
    thickRhombi: thickCount,
    thinRhombi: thinCount,
    thickThinRatio: thinCount > 0 ? Number((thickCount / thinCount).toFixed(4)) : 0,
    maxGaloisResidual: Number(maxGaloisResidual.toExponential(3)),
    maxConjBand: Number(maxConjBand.toFixed(4)),
    observedPoints: degraded.length,
    braggClarity: Number(diff.peakScore.toFixed(4)),
    anglePeakCount: hist.peakCount,
  };
}

function toCsv(rows) {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object');
  const lines = [keys.join(',')];
  for (const r of rows) {
    lines.push(keys.map((k) => JSON.stringify(r[k] ?? '')).join(','));
  }
  return lines.join('\n') + '\n';
}

function writeOutput(data, outPath, format) {
  const text =
    format === 'csv' && Array.isArray(data)
      ? toCsv(data)
      : JSON.stringify(data, null, 2) + '\n';
  if (outPath) {
    const resolved = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, text, 'utf8');
  } else {
    process.stdout.write(text);
  }
}

async function cmdDiscover() {
  const probes = [
    { id: '1d-golden-fibonacci', stage: 0, slope1D: Number((1 / PHI).toFixed(4)), strip1D: 0.69 },
    { id: '1d-rational-periodic', stage: 0, slope1D: 0.5, strip1D: 0.69 },
    { id: 'ordinary-cube-3d', stage: 1, theta4: 0, theta5: 0, includeExtraDims: false, usePenroseRhombi: false },
    { id: 'partial-so5-tilt', stage: 2, theta4: 0.65, theta5: 0.25, includeExtraDims: true, usePenroseRhombi: false },
    { id: 'exact-p3-penrose', stage: 3, theta4: 1, theta5: 1, includeExtraDims: true, usePenroseRhombi: true },
    { id: 'galois-sqrt5-mirror', stage: 4, theta4: 1, theta5: 1, includeExtraDims: true, usePenroseRhombi: true },
    { id: 'recovery-exact', stage: 5, theta4: 1, theta5: 1, includeExtraDims: true, usePenroseRhombi: true, degradeMode: 'exact' },
    { id: 'recovery-noisy-dropout', stage: 5, theta4: 1, theta5: 1, includeExtraDims: true, usePenroseRhombi: true, degradeMode: 'noisy', quantStep: 0.22, noiseAmp: 0.14 },
  ];

  const results = probes.map((p) => {
    const metrics = runConfig(p);
    const url = buildShareUrl({
      baseHref: '../../index.html',
      params: {
        st: p.stage,
        ...(p.slope1D !== undefined ? { m: p.slope1D } : {}),
        ...(p.theta4 !== undefined ? { t4: p.theta4 } : {}),
        ...(p.theta5 !== undefined ? { t5: p.theta5 } : {}),
        ...(p.degradeMode ? { deg: p.degradeMode } : {}),
      },
    });
    const envelope = buildConfigEnvelope({
      experiment: 'penrose-demo',
      name: p.id,
      params: p,
    });
    return { id: p.id, ...metrics, url, envelope };
  });

  return { experiment: 'penrose-demo', probed: results.length, results };
}

async function cmdVerify(recipesPath, quiet) {
  const checks = [];
  const check = (name, ok, detail = '') => {
    checks.push({ name, ok, detail });
    if (!quiet) {
      process.stderr.write(`[verify] ${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}\n`);
    }
  };

  // 1. 1D Golden slope produces L/S ratio = phi
  const g1d = runConfig({ stage: 0, slope1D: 1 / PHI, strip1D: 0.69 });
  check('1D golden cut-and-project L/S ratio == phi', Math.abs(g1d.lengthRatio - PHI) < 1e-3, `ratio=${g1d.lengthRatio}`);

  // 2. SO(5) frame orthonormality across intermediate & Penrose angles
  const mid = runConfig({ stage: 2, theta4: 0.5, theta5: 0.7 });
  check('SO(5) orthonormality M^T M = I_5', mid.orthoErr < 1e-12, `maxErr=${mid.orthoErr}`);

  // 3. Exact P3 Penrose thick/thin ratio near phi and 5-fold/10-fold angular peaks
  const p3 = runConfig({ stage: 3, theta4: 1, theta5: 1, usePenroseRhombi: true });
  check(
    'exact P3 Penrose rhombi & 5/10-fold angular peaks',
    p3.thickRhombi > 0 && p3.thinRhombi > 0 && Math.abs(p3.thickThinRatio - PHI) < 0.2 && p3.anglePeakCount >= 5,
    `thick=${p3.thickRhombi}, thin=${p3.thinRhombi}, ratio=${p3.thickThinRatio}, peaks=${p3.anglePeakCount}`,
  );

  // 4. Galois conjugation exact identity in Q(sqrt(5))
  const gal = runConfig({ stage: 4, theta4: 1, theta5: 1, usePenroseRhombi: true });
  check('Q(sqrt(5)) Galois conjugate == E_perp x-coord', gal.maxGaloisResidual < 1e-12, `residual=${gal.maxGaloisResidual}`);

  // 5. Optional recipes verification
  const recipeResults = [];
  if (recipesPath) {
    const catalog = loadRecipesFile(recipesPath);
    for (const r of catalog.recipes) {
      const p = r.envelope?.params || {};
      const res = runConfig(p);
      const ok = Number.isFinite(res.accepted2D ?? res.acceptedCount);
      recipeResults.push({ id: r.id, ok, stage: res.stage, accepted: res.accepted2D ?? res.acceptedCount });
      check(`recipe ${r.id}`, ok, `stage=${res.stage}, accepted=${res.accepted2D ?? res.acceptedCount}`);
    }
  }

  const failed = checks.filter((c) => !c.ok);
  if (failed.length) {
    throw new Error(`${failed.length} verification check(s) failed`);
  }
  return { ok: true, checks, recipes: recipeResults };
}

async function main() {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      stage: { type: 'string' },
      config: { type: 'string' },
      slope1D: { type: 'string' },
      strip1D: { type: 'string' },
      theta4: { type: 'string' },
      theta5: { type: 'string' },
      slab: { type: 'string' },
      window: { type: 'string' },
      p3: { type: 'boolean' },
      degrade: { type: 'string' },
      quant: { type: 'string' },
      noise: { type: 'string' },
      param: { type: 'string' },
      values: { type: 'string' },
      recipes: { type: 'string' },
      out: { type: 'string' },
      format: { type: 'string' },
      quiet: { type: 'boolean' },
    },
  });

  const subcmd = positionals[0];
  if (values.help || !subcmd) {
    process.stdout.write(USAGE);
    process.exit(subcmd ? 0 : 1);
  }

  const format = values.format || 'json';
  const baseFromConfig = values.config ? loadConfigInput(values.config).params || {} : {};
  const opts = {
    ...baseFromConfig,
    ...(values.stage !== undefined ? { stage: Number(values.stage) } : {}),
    ...(values.slope1D !== undefined ? { slope1D: numOpt(values.slope1D) } : {}),
    ...(values.strip1D !== undefined ? { strip1D: numOpt(values.strip1D) } : {}),
    ...(values.theta4 !== undefined ? { theta4: numOpt(values.theta4) } : {}),
    ...(values.theta5 !== undefined ? { theta5: numOpt(values.theta5) } : {}),
    ...(values.slab !== undefined ? { slabHalfThickness: numOpt(values.slab) } : {}),
    ...(values.window !== undefined ? { windowRadius: numOpt(values.window) } : {}),
    ...(values.p3 ? { usePenroseRhombi: true } : {}),
    ...(values.degrade ? { degradeMode: values.degrade } : {}),
    ...(values.quant !== undefined ? { quantStep: numOpt(values.quant) } : {}),
    ...(values.noise !== undefined ? { noiseAmp: numOpt(values.noise) } : {}),
  };

  if (subcmd === 'run') {
    writeOutput(runConfig(opts), values.out, format);
    return;
  }

  if (subcmd === 'sweep') {
    const param = values.param || 'theta4';
    const vals = (values.values || '0,0.25,0.5,0.75,1')
      .split(',')
      .map((s) => (Number.isFinite(Number(s.trim())) ? Number(s.trim()) : s.trim()));
    const rows = vals.map((v) => runConfig({ ...opts, [param]: v }));
    writeOutput(rows, values.out, format);
    return;
  }

  if (subcmd === 'discover') {
    writeOutput(await cmdDiscover(), values.out, format);
    return;
  }

  if (subcmd === 'verify') {
    const report = await cmdVerify(values.recipes, !!values.quiet);
    if (values.out) writeOutput(report, values.out, 'json');
    return;
  }

  throw new Error(`Unknown subcommand "${subcmd}"`);
}

main().catch((err) => {
  process.stderr.write(`Error: ${err?.message ?? String(err)}\n`);
  process.exit(1);
});
