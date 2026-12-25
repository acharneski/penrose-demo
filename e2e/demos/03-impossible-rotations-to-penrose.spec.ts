import { expect, test } from "@playwright/test";
import {
  closeSettings,
  demoClick,
  demoSetCheckbox,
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
    "That ordinary cube was really a shadow of a five-dimensional lattice Z five, viewed where axes e four and e five had zero length.",
  unlock:
    "Stepping into Stage two unlocks two hidden rotational freedoms, theta four and theta five. Ghost axes appear as extra dimensions rotate into view.",
  sweep:
    "Sweep theta four and theta five manually: the lattice shears in ways impossible for any rigid 3D body, while colored landmarks stay continuously tracked.",
  glide:
    "Now click Glide to Penrose. The five basis vectors rotate smoothly into a symmetric five-pointed star.",
  stage3:
    "In Stage three, flattening the selected two-faces of Z five produces an exact P3 Penrose tiling of thick seventy-two degree and thin thirty-six degree rhombi.",
  window:
    "Adjusting the perpendicular acceptance window radius expands or contracts the decagonal region in internal space, adding or pruning tiles across the plane.",
  closing:
    "Nothing random happened. Penrose tiling is simply hypercubic adjacency viewed from an irrational five-dimensional angle.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "03-impossible-rotations-to-penrose",
    title: "Episode 3 — Impossible Rotations: From Z⁵ to Penrose",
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

test("Episode 3: Impossible 4D/5D rotations into exact Penrose tiling", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 3",
    title: "Impossible Rotations: Z⁵ → Penrose",
    subtitle:
      "Unlocking θ₄ and θ₅ to rotate hidden ghost axes into a 5-fold Penrose P3 rhomb tiling.",
    commands: ["3D ← 4D, 5D", "Glide to Penrose", "Decagonal Window E⊥"],
  });

  await page.goto(appUrl);
  await waitForAppReady(page);
  await expect(page.locator("#view-split")).toBeVisible();

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.unlock, async () => {
    await goToStage(page, 2, paced, 600);
    if (paced) await page.waitForTimeout(900);
  });
  await expect(page.locator("#stage-badge")).toHaveText("3D ← 4D, 5D");
  await expect(page.locator("#ctrl-extra-dims")).toBeVisible();
  await demo.capture(
    page,
    "01-stage2-impossible-rotations",
    "Stage 2: Extra-dimensional rotations θ₄ and θ₅ unlocked with ghost axes e₄, e₅ visible.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.sweep, async () => {
    await demoSweepSlider(page, "#slider-theta4", 0.72, paced, {
      durationMs: 800,
      pauseAfterMs: 250,
    });
    await demoSweepSlider(page, "#slider-theta5", 0.64, paced, {
      durationMs: 800,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "02-swept-theta4-theta5",
    "Non-rigid 3D shadow deformation as θ₄ and θ₅ rotate hidden Z⁵ coordinates into view.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.glide, async () => {
    await ensureControlVisible(page, "#btn-glide-penrose", paced, { dock: true });
    await demoClick(page, page.locator("#btn-glide-penrose"), paced, 400);
    await page.waitForFunction(
      () =>
        document.getElementById("val-theta4")?.textContent?.trim() === "1.00" &&
        document.getElementById("val-theta5")?.textContent?.trim() === "1.00",
      { timeout: 5000 },
    );
    await waitForRender(page);
  });
  await demo.capture(
    page,
    "03-glided-to-penrose-orientation",
    "At (θ₄, θ₅) = (1.00, 1.00), all five basis vectors form a symmetric 5-pointed star.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.stage3, async () => {
    await goToStage(page, 3, paced, 600);
  });
  await expect(page.locator("#stage-badge")).toHaveText("2D ← 5D");
  await expect(page.locator("#chk-exact-penrose")).toBeChecked();
  await demo.capture(
    page,
    "04-stage3-penrose-tiling",
    "Stage 3: Exact P3 Penrose tiling of thick (72°) and thin (36°) rhombi with decagonal window E⊥.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.window, async () => {
    await demoSweepSlider(page, "#slider-window", 1.48, paced, {
      durationMs: 750,
      pauseAfterMs: 250,
    });
    await demoSweepSlider(page, "#slider-window", 0.85, paced, {
      durationMs: 750,
      pauseAfterMs: 250,
    });
    await demoSweepSlider(page, "#slider-window", 1.15, paced, {
      durationMs: 550,
      pauseAfterMs: 250,
    });
    await demoSetCheckbox(page, "#chk-exact-penrose", true, paced, 200);
  });
  await demo.capture(
    page,
    "05-penrose-window-tuned",
    "Perpendicular acceptance window radius w tuned to show the decagonal cut-and-project selection.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.closing, async () => {
    await closeSettings(page, paced, 250);
  });
  await showOutroSplash(page, narrator);
});
