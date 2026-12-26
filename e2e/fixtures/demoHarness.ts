import { createServer, type Server } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import type { Page } from "@playwright/test";
import { DemoReport, DemoNarrator } from "../../../../packages/e2e-demo-kit/dist/index.js";
import { createSplashHelpers } from "./splash";
import {
  demoClick,
  demoSelect,
  demoType,
  installDemoCursor,
} from "./uiMotion";

export { demoClick, demoSelect, demoType, installDemoCursor };

const PROJECT_NAME = "penrose-demo";
const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const MATH_ROOT = path.resolve(REPO_ROOT, "..", "..");
export const DEMO_ROOT = path.join(REPO_ROOT, "demo");
export const SERIES_DIR = path.join(DEMO_ROOT, "series");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};

const splash = createSplashHelpers({
  brandLabel: "Penrose via Dimensional Projection",
  repoUrl: "https://math.cognotik.com/experiments/penrose-demo/index.html",
  installCmd: "cd experiments/penrose-demo && python3 -m http.server 8080",
});

export const { showIntroSplash, showOutroSplash } = splash;

interface StaticServer {
  url: string;
  stop: () => Promise<void>;
}

async function startStaticAppServer(): Promise<StaticServer> {
  const server: Server = createServer((req, res) => {
    const rawUrl = req.url ?? "/";
    const pathname = decodeURIComponent(rawUrl.split("?")[0] ?? "/");
    const rel =
      pathname === "/"
        ? "experiments/penrose-demo/index.html"
        : pathname.replace(/^\/+/, "");
    let filePath = path.resolve(MATH_ROOT, rel);

    if (!filePath.startsWith(MATH_ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end(`Not found: ${pathname}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const body = readFileSync(filePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(body);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${addr.port}/experiments/penrose-demo/index.html`;

  return {
    url,
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

/**
 * Wait two animation frames so the canvases have rendered the latest state.
 */
export async function waitForRender(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/**
 * Wait for the revamped Math experiment shell and Penrose stage to finish booting.
 */
export async function waitForAppReady(page: Page): Promise<void> {
  await page.locator("#stage").waitFor({ state: "visible" });
  await page.locator("#stage-badge").waitFor({ state: "visible" });
  await page.locator("#btn-settings").waitFor({ state: "visible" });
  await waitForRender(page);
}

/**
 * Read the floating HUD telemetry badge and stage label.
 */
export async function readHudTelemetry(
  page: Page,
): Promise<{ badge: string; stage: string }> {
  const badge = (await page.locator("#stage-badge").textContent())?.trim() ?? "";
  const stage =
    (await page.locator("#telemetry-stage").textContent())?.trim() ?? "";
  return { badge, stage };
}

export type SettingsTabId = "tab-sim" | "tab-vis" | "tab-analysis" | "tab-about";

/**
 * Open the centralized `.exp-settings-popup` dialog if it is currently closed.
 * Optionally dock it to the right split pane so canvases remain unobstructed.
 */
export async function openSettings(
  page: Page,
  paced: boolean,
  options: { dock?: boolean; pauseAfterMs?: number } = {},
): Promise<void> {
  const { dock = false, pauseAfterMs = 240 } = options;
  const popup = page.locator("#settings-popup");
  if (await popup.isHidden()) {
    await demoClick(page, page.locator("#btn-settings"), paced, pauseAfterMs);
    await popup.waitFor({ state: "visible" });
  }
  if (dock) {
    await dockSettings(page, true, paced, pauseAfterMs);
  }
}

/**
 * Close the centralized `.exp-settings-popup` dialog for clean full-viewport shots.
 */
export async function closeSettings(
  page: Page,
  paced: boolean,
  pauseAfterMs = 240,
): Promise<void> {
  const popup = page.locator("#settings-popup");
  if (await popup.isVisible()) {
    await demoClick(
      page,
      page.locator("#btn-close-settings"),
      paced,
      pauseAfterMs,
    );
    await popup.waitFor({ state: "hidden" });
    await waitForRender(page);
  }
}

/**
 * Dock (`docked = true`) or undock (`docked = false`) the Settings panel.
 */
export async function dockSettings(
  page: Page,
  docked: boolean,
  paced: boolean,
  pauseAfterMs = 240,
): Promise<void> {
  if (docked) {
    await openSettings(page, paced, { dock: false, pauseAfterMs: 160 });
  }
  const currentDock = await page.locator("#app").getAttribute("data-dock");
  const isDocked = currentDock === "right" || currentDock === "left";
  if (isDocked !== docked) {
    await demoClick(page, page.locator("#btn-dock"), paced, pauseAfterMs);
    await waitForRender(page);
  }
}

/**
 * Switch to a tab inside `.exp-settings-popup` (`tab-sim`, `tab-vis`, `tab-analysis`, `tab-about`).
 */
export async function selectSettingsTab(
  page: Page,
  tabId: SettingsTabId,
  paced: boolean,
  options: { dock?: boolean; pauseAfterMs?: number } = {},
): Promise<void> {
  const { dock = false, pauseAfterMs = 220 } = options;
  await openSettings(page, paced, { dock, pauseAfterMs: 180 });
  const tab = page.locator(`#${tabId}`);
  const selected = await tab.getAttribute("aria-selected");
  if (selected !== "true") {
    await demoClick(page, tab, paced, pauseAfterMs);
    await waitForRender(page);
  }
}

/**
 * Expand a collapsible `<details class="exp-section">` if it is currently collapsed.
 */
export async function expandSection(
  page: Page,
  sectionSelector: string,
  paced: boolean,
  pauseAfterMs = 200,
): Promise<void> {
  const details = page.locator(sectionSelector).first();
  const isOpen = await details.evaluate((el) => (el as HTMLDetailsElement).open);
  if (!isOpen) {
    await demoClick(
      page,
      details.locator(":scope > summary.exp-section-summary"),
      paced,
      pauseAfterMs,
    );
  }
}

/**
 * Ensure a control (inside or outside `.exp-settings-popup`) is visible and
 * interactable by opening Settings (docked by default), switching to its
 * containing `[role="tabpanel"]`, expanding any collapsed `<details.exp-section>`
 * ancestors, and scrolling the control into view.
 */
export async function ensureControlVisible(
  page: Page,
  selector: string,
  paced: boolean,
  options: { dock?: boolean } = {},
): Promise<void> {
  const { dock = true } = options;
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const inPopup = Boolean(el.closest("#settings-popup"));
    const panel = el.closest('[role="tabpanel"]');
    const tabId = panel?.getAttribute("aria-labelledby") ?? null;
    const closedSectionIds: string[] = [];
    let cur: Element | null = el;
    while (cur) {
      if (
        cur.tagName === "DETAILS" &&
        cur.classList.contains("exp-section") &&
        !(cur as HTMLDetailsElement).open
      ) {
        const sid = cur.getAttribute("data-section-id");
        if (sid) closedSectionIds.push(sid);
      }
      cur = cur.parentElement;
    }
    return { inPopup, tabId, closedSectionIds };
  }, selector);

  if (!info) {
    throw new Error(`Control not found in DOM: ${selector}`);
  }

  if (info.inPopup) {
    await openSettings(page, paced, { dock, pauseAfterMs: 180 });
    if (info.tabId) {
      await selectSettingsTab(
        page,
        info.tabId as SettingsTabId,
        paced,
        { dock: false, pauseAfterMs: 180 },
      );
    }
    for (const sid of info.closedSectionIds.reverse()) {
      await expandSection(
        page,
        `details.exp-section[data-section-id="${sid}"]`,
        paced,
        180,
      );
    }
  }

  const target = page.locator(selector).first();
  await target.scrollIntoViewIfNeeded();
}

/**
 * Click a stage pill in the Dimensional Ladder stepper (`0` through `5`).
 */
export async function goToStage(
  page: Page,
  stageId: number,
  paced: boolean,
  pauseAfterMs = 400,
): Promise<void> {
  const selector = `#stage-stepper .step-pill[data-stage="${stageId}"]`;
  await ensureControlVisible(page, selector, paced, { dock: true });
  const pill = page.locator(selector);
  await demoClick(page, pill, paced, pauseAfterMs);
  await waitForRender(page);
}

/**
 * Smoothly animate a range slider (`<input type="range">`) to `targetValue`,
 * moving the visible cursor along the track when `paced` is true.
 */
export async function demoSweepSlider(
  page: Page,
  selector: string,
  targetValue: number,
  paced: boolean,
  options: { steps?: number; durationMs?: number; pauseAfterMs?: number } = {},
): Promise<void> {
  const { steps = 20, durationMs = 700, pauseAfterMs = 250 } = options;
  await ensureControlVisible(page, selector, paced, { dock: true });
  const slider = page.locator(selector);
  await slider.scrollIntoViewIfNeeded();

  const meta = await slider.evaluate((el) => {
    const input = el as HTMLInputElement;
    return {
      min: parseFloat(input.min || "0"),
      max: parseFloat(input.max || "1"),
      cur: parseFloat(input.value || "0"),
    };
  });

  if (!paced) {
    await slider.evaluate((el, val) => {
      const input = el as HTMLInputElement;
      input.value = String(val);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, targetValue);
    await waitForRender(page);
    return;
  }

  const box = await slider.boundingBox();
  const fracFor = (v: number) =>
    meta.max === meta.min ? 0.5 : Math.max(0, Math.min(1, (v - meta.min) / (meta.max - meta.min)));

  if (box) {
    const startX = box.x + 8 + (box.width - 16) * fracFor(meta.cur);
    const y = box.y + box.height / 2;
    await page.mouse.move(startX, y, { steps: 12 });
    await page.waitForTimeout(80);
  }

  const stepDelay = Math.max(16, Math.round(durationMs / steps));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const val = meta.cur + (targetValue - meta.cur) * t;
    if (box) {
      const x = box.x + 8 + (box.width - 16) * fracFor(val);
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y, { steps: 1 });
    }
    await slider.evaluate((el, v) => {
      const input = el as HTMLInputElement;
      input.value = String(v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, val);
    await page.waitForTimeout(stepDelay);
  }

  await slider.evaluate((el, v) => {
    const input = el as HTMLInputElement;
    input.value = String(v);
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, targetValue);
  await waitForRender(page);
  await page.waitForTimeout(pauseAfterMs);
}

/**
 * Toggle a checkbox to a desired boolean state using `demoClick`.
 */
export async function demoSetCheckbox(
  page: Page,
  selector: string,
  checked: boolean,
  paced: boolean,
  pauseAfterMs = 250,
): Promise<void> {
  await ensureControlVisible(page, selector, paced, { dock: true });
  const input = page.locator(selector);
  const current = await input.isChecked();
  if (current !== checked) {
    await demoClick(page, input, paced, pauseAfterMs);
    await waitForRender(page);
  }
}

/**
 * Smoothly drag across `#canvas-3d` to orbit the 3D lattice camera.
 */
export async function demoOrbit3D(
  page: Page,
  fromFx: number,
  fromFy: number,
  toFx: number,
  toFy: number,
  paced: boolean,
  pauseAfterMs = 300,
): Promise<void> {
  const box = await page.locator("#canvas-3d").boundingBox();
  if (!box) throw new Error("#canvas-3d not visible");
  const x0 = box.x + box.width * fromFx;
  const y0 = box.y + box.height * fromFy;
  const x1 = box.x + box.width * toFx;
  const y1 = box.y + box.height * toFy;

  await page.mouse.move(x0, y0, { steps: paced ? 14 : 1 });
  await page.mouse.down();
  await page.mouse.move(x1, y1, { steps: paced ? 28 : 4 });
  await page.mouse.up();
  await waitForRender(page);
  if (paced) {
    await page.waitForTimeout(pauseAfterMs);
  }
}

/**
 * Smoothly move to and optionally click a normalized point `(fx, fy)` on `#canvas-2d`.
 */
export async function demoPointCanvas2D(
  page: Page,
  fx: number,
  fy: number,
  paced: boolean,
  options: { click?: boolean; pauseAfterMs?: number } = {},
): Promise<void> {
  const { click = true, pauseAfterMs = 300 } = options;
  const box = await page.locator("#canvas-2d").boundingBox();
  if (!box) throw new Error("#canvas-2d not visible");
  const x = box.x + box.width * fx;
  const y = box.y + box.height * fy;

  await page.mouse.move(x, y, { steps: paced ? 16 : 1 });
  if (paced) await page.waitForTimeout(120);
  if (click) {
    await page.mouse.click(x, y);
  }
  await waitForRender(page);
  if (paced) {
    await page.waitForTimeout(pauseAfterMs);
  }
}

export interface EpisodeContext {
  slug: string;
  title: string;
  appUrl: string;
  demo: DemoReport;
  narrator: DemoNarrator;
  stopAll: (passed: boolean, rawVideoPath?: string) => Promise<void>;
}

export async function setupEpisode(options: {
  slug: string;
  title: string;
  narrationLines: readonly string[];
}): Promise<EpisodeContext> {
  const episodeDir = path.join(SERIES_DIR, options.slug);
  const demo = new DemoReport({
    demoDir: episodeDir,
    demoRoot: DEMO_ROOT,
    title: options.title,
    projectName: PROJECT_NAME,
    experimentHref: "../../../index.html",
    companionHref: "../../../../../companion/penrose-demo/index.html",
  });
  const narrator = new DemoNarrator({
    onSpeak: (text) => demo.logNarration(text),
  });

  demo.init();
  await narrator.prerender(options.narrationLines);

  if (process.env.DEMO_THEME?.trim()) {
    demo.setTheme(process.env.DEMO_THEME.trim());
  }

  const server = await startStaticAppServer();

  return {
    slug: options.slug,
    title: options.title,
    appUrl: server.url,
    demo,
    narrator,
    stopAll: async (passed: boolean, rawVideoPath?: string) => {
      try {
        if (passed && narrator.enabled && rawVideoPath) {
          const composed = narrator.composeVideo(
            rawVideoPath,
            demo.demoDir,
            "video",
          );
          demo.setVideo({
            videoRelPath: path.basename(composed.videoPath),
            srtRelPath: path.basename(composed.srtPath),
            vttRelPath: path.basename(composed.vttPath),
            ttsProvider: composed.provider,
            durationSec: composed.durationSec,
            cueCount: composed.cueCount,
          });
        }
      } finally {
        narrator.cleanup();
        demo.write();
        await server.stop();
      }
    },
  };
}
