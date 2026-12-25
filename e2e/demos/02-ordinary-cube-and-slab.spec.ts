import { expect, test } from "@playwright/test";
import {
  closeSettings,
  demoOrbit3D,
  demoSetCheckbox,
  demoSweepSlider,
  installDemoCursor,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForAppReady,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Stage one begins on completely familiar ground: a three-dimensional cubic lattice Z cubed sliced by a glowing two-dimensional slab.",
  orbit:
    "Drag directly on the 3D canvas to orbit the camera. Points inside the slab glow gold and drop cleanly onto the 2D plane.",
  tilt:
    "Tilting the lattice around X and Y rotates the cube in ordinary three-dimensional space, shifting which periodic plane intersects the slab.",
  slab:
    "Thickening the cutting slab pulls more layers of Z cubed into the selection, while narrowing it isolates a single crisp slice.",
  layers:
    "Visual layer toggles let us hide or reveal the glowing slab and projected 2D tiles so we can inspect the raw lattice geometry.",
  closing:
    "No matter how we rotate a 3D cube, every slice stays periodic. Next, we unlock the fourth and fifth dimensions.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "02-ordinary-cube-and-slab",
    title: "Episode 2 — The Ordinary 3D Cube & Cutting Slab",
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

test("Episode 2: Ordinary 3D cubic lattice and cutting slab", async ({ page }) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 2",
    title: "The Ordinary 3D Cube & Cutting Slab",
    subtitle:
      "Orbiting Z³, tilting in 3D space, and slicing periodic 2D lattices with a cutting slab.",
    commands: ["2D ← 3D", "3D Orbit & Tilt", "Slab Thickness τ"],
  });

  await page.goto(appUrl);
  await waitForAppReady(page);
  await expect(page.locator("#view-split")).toBeVisible();
  await expect(page.locator("#stage-badge")).toHaveText("2D ← 3D");

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "01-stage1-initial-cube",
    "Stage 1: 3D cubic lattice Z³ with glowing cutting slab, 2D projected slice, and perpendicular space.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.orbit, async () => {
    await demoOrbit3D(page, 0.35, 0.5, 0.7, 0.35, paced, 300);
    await demoOrbit3D(page, 0.7, 0.35, 0.45, 0.62, paced, 300);
  });
  await demo.capture(
    page,
    "02-orbited-3d-view",
    "Orbited 3D camera highlighting the glowing cutting slab intersecting Z³.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.tilt, async () => {
    await demoSweepSlider(page, "#slider-rotx", 0.52, paced, {
      durationMs: 750,
      pauseAfterMs: 250,
    });
    await demoSweepSlider(page, "#slider-roty", 0.44, paced, {
      durationMs: 750,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "03-tilted-cube",
    "Ordinary 3D tilt (Tilt X and Tilt Y) shifts the periodic plane intersecting the slab.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.slab, async () => {
    await demoSweepSlider(page, "#slider-slab", 1.25, paced, {
      durationMs: 700,
      pauseAfterMs: 300,
    });
    await demoSweepSlider(page, "#slider-slab", 0.35, paced, {
      durationMs: 700,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "04-narrow-slab",
    "Narrowing the slab thickness τ isolates a crisp periodic layer of lattice vertices.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.layers, async () => {
    await demoSetCheckbox(page, "#chk-slab", false, paced, 400);
    await demoSetCheckbox(page, "#chk-rhombi", false, paced, 400);
    await demoSetCheckbox(page, "#chk-slab", true, paced, 350);
    await demoSetCheckbox(page, "#chk-rhombi", true, paced, 300);
  });
  await demo.capture(
    page,
    "05-layers-restored",
    "Visual layers restored with cutting slab and projected 2D tiles active.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.closing, async () => {
    await closeSettings(page, paced, 250);
  });
  await showOutroSplash(page, narrator);
});
