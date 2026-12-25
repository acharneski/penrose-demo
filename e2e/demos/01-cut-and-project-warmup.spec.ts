import { expect, test } from "@playwright/test";
import {
  closeSettings,
  demoClick,
  demoSweepSlider,
  ensureControlVisible,
  goToStage,
  installDemoCursor,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForAppReady,
  waitForRender,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Penrose tilings look mysterious, yet they come from slicing a regular grid at an irrational angle. Let's start in two dimensions.",
  stage0:
    "In Stage zero, a narrow strip sweeps across the square integer lattice Z squared and projects nearby points onto a one-dimensional line.",
  rational:
    "Switch to the rational slope one half. The projected intervals repeat periodically, producing a simple crystal pattern.",
  golden:
    "Now switch to the golden slope, one over phi. Suddenly the Long and Short tiles form an aperiodic Fibonacci sequence—with zero randomness.",
  strip:
    "Widening or narrowing the strip half-width changes how many lattice points qualify for projection, tuning the density of the one-dimensional chain.",
  bridge:
    "With cut-and-project clear in two dimensions, we step forward to Stage one—an ordinary three-dimensional cube sliced by a plane.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "01-cut-and-project-warmup",
    title: "Episode 1 — 1D Cut-and-Project Warmup",
    narrationLines: Object.values(NARRATION),
  });
});

test.beforeEach(({}, testInfo) => {
  ep?.demo.startSection(testInfo.title);
});

test.afterEach(async ({ page }, testInfo) => {
  const video = page.video();
  if (video) {
    rawVideoPath = await video.path();
  }
  passed = testInfo.status === "passed";
  ep?.demo.endSection(passed ? "passed" : "failed", testInfo.duration);
});

test.afterAll(async () => {
  await ep?.stopAll(passed, rawVideoPath);
});

test("Episode 1: 1D cut-and-project warmup from Z²", async ({ page }) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 1",
    title: "1D Cut-and-Project Warmup",
    subtitle:
      "How slicing a regular 2D square lattice at golden slope 1/φ yields an aperiodic Fibonacci chain.",
    commands: ["1D ← 2D", "Rational 1/2", "Golden 1/φ"],
  });

  await page.goto(appUrl);
  await waitForAppReady(page);

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.stage0, async () => {
    await goToStage(page, 0, paced, 450);
  });
  await expect(page.locator("#view-ladder1d")).toBeVisible();
  await expect(page.locator("#stage-badge")).toHaveText("1D ← 2D");
  await demo.capture(
    page,
    "01-stage0-golden-initial",
    "Stage 0: 2D square lattice Z² cut-and-projected onto a 1D line at golden slope 1/φ.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.rational, async () => {
    await ensureControlVisible(page, "#btn-slope-rational", paced, { dock: true });
    await demoClick(page, page.locator("#btn-slope-rational"), paced, 500);
    await waitForRender(page);
  });
  await expect(page.locator("#val-slope1d")).toHaveText("0.5000");
  await demo.capture(
    page,
    "02-rational-slope",
    "Rational slope m = 0.5000 produces a strictly periodic repeating sequence.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.golden, async () => {
    await ensureControlVisible(page, "#btn-slope-golden", paced, { dock: true });
    await demoClick(page, page.locator("#btn-slope-golden"), paced, 500);
    await waitForRender(page);
  });
  await expect(page.locator("#val-slope1d")).toHaveText("0.6180");
  await demo.capture(
    page,
    "03-golden-fibonacci",
    "Golden slope m = 1/φ ≈ 0.6180 generates an aperiodic Fibonacci sequence of Long and Short tiles.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.strip, async () => {
    await demoSweepSlider(page, "#slider-strip1d", 1.0, paced, {
      durationMs: 700,
      pauseAfterMs: 300,
    });
    await demoSweepSlider(page, "#slider-strip1d", 0.45, paced, {
      durationMs: 700,
      pauseAfterMs: 300,
    });
    await demoSweepSlider(page, "#slider-strip1d", 0.69, paced, {
      durationMs: 500,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "04-strip-width-tuned",
    "Adjusting the strip half-width controls which lattice points enter the 1D projection.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.bridge, async () => {
    await closeSettings(page, paced, 240);
    await demoClick(page, page.locator("#btn-next-stage"), paced, 500);
    await waitForRender(page);
  });
  await expect(page.locator("#stage-badge")).toHaveText("2D ← 3D");
  await demo.capture(
    page,
    "05-bridge-to-stage1",
    "Stepping forward to Stage 1: the familiar 3D cubic lattice Z³ and its 2D cutting slab.",
    { fullPage: false },
  );

  await showOutroSplash(page, narrator);
});
