import { expect, test } from "@playwright/test";
import {
  closeSettings,
  demoPointCanvas2D,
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
    "Stage four reveals the algebraic mirror behind the geometry: every Penrose vertex lives in the number field Q adjoin square root of five.",
  inspect:
    "Each vertex has an integer Z five index, a physical coordinate a plus b root five, and a Galois conjugate a minus b root five in perpendicular space.",
  table:
    "Click rows in the algebraic table to highlight vertices simultaneously in the 3D shadow, the 2D Penrose plane, and the Galois conjugate plot.",
  canvas:
    "You can also click directly on vertices in the 2D Penrose plane. Notice how nearby physical points jump across the conjugate plot, while the field norm stays exact.",
  closing:
    "Higher-dimensional geometry and irrational algebraic conjugation are two views of the exact same mathematical structure.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "04-algebraic-sqrt5-mirror",
    title: "Episode 4 — The ℚ(√5) Algebraic Mirror",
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

test("Episode 4: Q(sqrt(5)) Galois conjugate algebraic mirror", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 4",
    title: "The ℚ(√5) Algebraic Mirror",
    subtitle:
      "Flipping √5 ↦ −√5 maps physical Penrose coordinates directly to the hidden perpendicular window.",
    commands: ["ℚ(√5)", "a + b√5 ↔ a − b√5", "Linked Selection"],
  });

  await page.goto(appUrl);
  await waitForAppReady(page);
  await goToStage(page, 4, paced, 500);
  await selectSettingsTab(page, "tab-analysis", paced, { dock: true, pauseAfterMs: 240 });
  await expect(page.locator("#stage-badge")).toHaveText("ℚ(√5)");
  await expect(page.locator("#algebra-inspector")).toBeVisible();

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "01-stage4-algebraic-mirror",
    "Stage 4: Linked 3D shadow, 2D Penrose plane, Galois-conjugate scatter plot, and Q(√5) inspector.",
    { fullPage: false },
  );

  await narrator.say(page, NARRATION.inspect);

  const rows = page.locator("#alg-table-body tr");
  await expect(rows.first()).toBeVisible();

  await narrator.speakDuring(page, NARRATION.table, async () => {
    const count = await rows.count();
    const indices = [1, 3, 5].filter((i) => i < count);
    for (const idx of indices) {
      // Hovering a table row rebuilds #alg-table-body innerHTML, so click by
      // bounding-box coordinates to avoid Playwright retrying a detached <tr>.
      const box = await rows.nth(idx).boundingBox();
      if (box) {
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        await page.mouse.move(cx, cy, { steps: paced ? 14 : 1 });
        if (paced) await page.waitForTimeout(120);
        await page.mouse.click(cx, cy);
        if (paced) await page.waitForTimeout(450);
      }
      await waitForRender(page);
    }
  });
  await demo.capture(
    page,
    "02-table-vertex-selected",
    "Selecting a vertex in the Q(√5) table highlights its linked position across all three viewports.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.canvas, async () => {
    await demoPointCanvas2D(page, 0.5, 0.5, paced, {
      click: true,
      pauseAfterMs: 450,
    });
    await demoPointCanvas2D(page, 0.58, 0.44, paced, {
      click: true,
      pauseAfterMs: 450,
    });
    await demoPointCanvas2D(page, 0.42, 0.56, paced, {
      click: true,
      pauseAfterMs: 450,
    });
  });
  await demo.capture(
    page,
    "03-canvas-vertex-picked",
    "Picking a vertex directly on the 2D Penrose canvas updates its exact a ± b√5 coordinates and field norm.",
    { fullPage: false },
  );

  await narrator.speakDuring(page, NARRATION.closing, async () => {
    await closeSettings(page, paced, 250);
  });
  await showOutroSplash(page, narrator);
});
