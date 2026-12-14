// Headless harness for the debug build (npm run build:debug).
// Opens the game in Chromium with a seeded Math.random, stops the render loop,
// and exposes ev(expr) to read and drive module state inside the page.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const debugBuild = resolve(root, 'build/Deadshire.debug.html');

/** Seeded Math.random so a run is repeatable. */
const seedScript = (seed) => `(() => { let s = ${seed} >>> 0; Math.random = () => {
  s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

/**
 * Launch the game. Returns { page, ev, errors, close }.
 * ev(src) evaluates src in the game module's scope and returns the JSON result.
 */
export async function launch({ seed = 1, freeze = true, file = debugBuild } = {}) {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seedScript(seed));
  await page.goto('file://' + file);
  await page.waitForFunction(() => globalThis.__DS, null, { timeout: 30000 });
  if (freeze) await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const ev = (src) => page.evaluate((s) => globalThis.__DS.ev(s), src);
  return { page, ev, errors, close: () => browser.close() };
}

/** Start a new game and skip the answerphone card, without pointer lock. */
export async function newGame(ev) {
  await ev(`localStorage.clear(); resumeData = null; begin(false); acceptStory(); mode = 'play'; 0`);
}

/** Advance the simulation by `seconds` of game time at a fixed step. */
export async function step(ev, seconds, dt = 1 / 50) {
  return ev(`(() => { for (let i = 0; i < ${Math.round(seconds / dt)}; i++) { if (mode !== 'play') mode = 'play'; update(${dt}); } return 1; })()`);
}

/** Render one frame (world + HUD) for a screenshot. */
export async function frame(ev) {
  return ev(`(loop(performance.now()), 1)`);
}
