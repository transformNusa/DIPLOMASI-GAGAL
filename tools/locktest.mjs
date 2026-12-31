import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const state = () => page.evaluate(() => { const g = window.__dg.engine, ui = window.__dg.ui; return { mode: g.mode, paused: g.paused, locked: g._locked, actualLock: document.pointerLockElement === g.canvas, lockHint: document.getElementById('lock-hint').classList.contains('is-visible'), pauseOpen: document.getElementById('pause').classList.contains('is-open'), hud: document.getElementById('hud').classList.contains('is-active'), menu: document.getElementById('menu').classList.contains('is-active') }; });
const steps = {};
try {
  await page.goto('http://127.0.0.1:5190/?map=kampung', { waitUntil: 'load' });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(900);
  await page.click('[data-action="quick-start"]');
  await page.waitForTimeout(1600);
  steps.afterStart = await state();
  await page.evaluate(() => { window.__dg.engine.requestPointerLock(); });
  await page.waitForTimeout(500);
  steps.afterLockRequest = await state();
  await page.screenshot({ path: 'tools/out/lock-hud.png' });
  await page.evaluate(() => { document.exitPointerLock(); });
  await page.waitForTimeout(700);
  steps.afterUnlock = await state();
  await page.screenshot({ path: 'tools/out/lock-pause.png' });
  await page.click('[data-action="pause-resume"]');
  await page.waitForTimeout(700);
  steps.afterResume = await state();
  // uji tombol Escape saat terkunci
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  steps.afterEscape = await state();
  console.log(JSON.stringify({ steps, logs }, null, 1));
} catch (e) { console.log(JSON.stringify({ error: String(e?.stack || e), steps, logs }, null, 1)); }
await browser.close();
