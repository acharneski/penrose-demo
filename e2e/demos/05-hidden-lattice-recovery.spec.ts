import { expect, test } from "@playwright/test";
import {
  demoClick,
  demoSelect,
  demoSetCheckbox,
  demoSweepSlider,
  ensureControlVisible,
  goToStage,
  installDemoCursor,
  selectSettingsTab,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForAppReady,
  waitForRender,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "In Stage five, we invert the puzzle. The 3D parent lattice is veiled and its hidden five-dimensional angles are concealed.",
  exact:
    "With an exact 2D observation, the diffraction spectrum glows with razor-sharp ten-fold Bragg peaks, immediately betraying hidden integer order.",
  windowed:
    "Switch to a tight windowed cut. Fewer points remain, yet the Bragg peaks and pair-angle histogram still preserve crisp rotational symmetry.",
  quantized:
    "Now quantize the observed points onto a coarse grid and widen the step size. Grid artifacts begin competing with the true quasiperiodic peaks.",
  noisy:
    "Add noise jitter and partial dropout. As jitter increases, high-frequency Bragg peaks wash out, showing where hidden regularity becomes hard to recover.",
  reveal:
    "Click Reveal Hidden Lattice to lift the veil and confirm the secret orientation, then unlock Free Explore to experiment across every control at once.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "05-hidden-lattice-recovery",
    title: "Episode 5 — Recovering the Hidden Lattice",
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

test("Episode 5: Hidden lattice recovery and diffraction degradation", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 5",
    title: "Recovering the Hidden Lattice",
    subtitle:
      "Probing veiled 2D point clouds with diffraction S(k), pair-angle histograms, and progressive degradation.",
    commands: ["Inverse Probe", "Diffraction S(k)", "Reveal Lattice"],
  });

  await page.goto(appUrl);
  await waitForAppReady(page);
  await goToStage(page, 5, paced, 500);
  await selectSettingsTab(page, "tab-analysis", paced, { dock: true, pauseAfterMs: 240 });
  await expect(page.locator("#stage-badge")).toHaveText("Inverse");
  await expect(page.locator("#ctrl-recovery")).toBeVisible();
  await expect(page.locator("#secret-readout")).toContainText("(?, ?)");

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "01-stage5-veiled-exact",
    "Stage 5: Veiled 3D parent lattice with exact 2D point cloud and sharp 2D diffraction Bragg peaks.",
    { fullPage: false },
  );

  await narrator.say(page, NARRATION.exact);

  await narrator.speakDuring(page, NARRATION.windowed, async () => {
    await demoSelect(page, page.locator("#select-degrade"), "windowed", paced, 450);
    await waitForRender(page);
  });
  await demo.capture(
    page,
    "02-degrade-windowed",
    "Tight windowed cut preserves rotational symmetry in the diffraction spectrum and pair-angle histogram.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.quantized, async () => {
    await demoSelect(page, page.locator("#select-degrade"), "quantized", paced, 350);
    await demoSweepSlider(page, "#slider-quant", 0.42, paced, {
      durationMs: 750,
      pauseAfterMs: 300,
    });
  });
  await demo.capture(
    page,
    "03-degrade-quantized",
    "Quantized grid observation with Δ = 0.42 introduces grid artifacts into S(k).",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.noisy, async () => {
    await demoSelect(page, page.locator("#select-degrade"), "noisy", paced, 350);
    await demoSweepSlider(page, "#slider-noise", 0.32, paced, {
      durationMs: 750,
      pauseAfterMs: 300,
    });
  });
  await demo.capture(
    page,
    "04-degrade-noisy",
    "Noisy observation with partial dropout washes out high-frequency Bragg peaks.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.reveal, async () => {
    await ensureControlVisible(page, "#select-degrade", paced, { dock: true });
    await demoSelect(page, page.locator("#select-degrade"), "exact", paced, 300);
    await demoClick(page, page.locator("#btn-reveal-veil"), paced, 450);
    await expect(page.locator("#secret-readout")).toContainText("Revealed:");
    await demoSetCheckbox(page, "#chk-free-explore", true, paced, 400);
    await waitForRender(page);
  });
  await expect(page.locator("#ctrl-extra-dims")).toBeVisible();
  await demo.capture(
    page,
    "05-revealed-and-free-explore",
    "Hidden 3D parent lattice revealed at (θ₄, θ₅) = (1.00, 1.00) with Free Explore unlocked.",
    { fullPage: false },
  );

  await showOutroSplash(page, narrator);
});
