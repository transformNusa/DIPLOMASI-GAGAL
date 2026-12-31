// Capture ADS / scope / hip screenshots for viewmodel QA.
import { chromium } from 'playwright-core';
import path from 'node:path';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const out = (name) => path.resolve('tools/out', name);
const wait = (ms) => page.waitForTimeout(ms);
async function boot(weapon) {
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=kampung&weapon=${weapon}&forceinput=1&quality=sedang&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await wait(2500);
  await page.evaluate(() => { window.__dg.engine.forceInput = true; });
}
const shots = [];
try {
  await boot('ss2');
  await page.screenshot({ path: out('aim-01-ss2-hip.png') });
  await page.evaluate(() => { const g = window.__dg.engine; g.input.ads = true; g.player.adsBlend = 1; g._updateCamera(0.016, performance.now()); g._updateViewmodel(0.016, performance.now()); g._render(); });
  await wait(1000);
  await page.screenshot({ path: out('aim-02-ss2-ads.png') });
  shots.push(await page.evaluate(() => { const g = window.__dg.engine, p = g.player, v = g.viewWeapons[p.weaponId]; return { ads: p.adsBlend, fov: g.camera.fov, inner: v.inner.position.toArray().map((n) => +n.toFixed(3)), innerVis: v.inner.visible, scoped: window.__dg.engine.renderer.info.render.calls }; }));
  await page.evaluate(() => { window.__dg.engine.input.ads = false; });
  await wait(500);
  await boot('spr2');
  await page.evaluate(() => { const g = window.__dg.engine; g.input.ads = true; g.player.adsBlend = 1; g._updateCamera(0.016, performance.now()); g._updateViewmodel(0.016, performance.now()); g._render(); });
  await wait(1000);
  await page.screenshot({ path: out('aim-03-spr2-scope.png') });
  shots.push(await page.evaluate(() => ({ ads: window.__dg.engine.player.adsBlend, fov: window.__dg.engine.camera.fov, scope: getComputedStyle(document.getElementById('scope-overlay')).opacity })));
  console.log(JSON.stringify({ shots, logs }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ error: String(e?.stack || e), shots, logs }, null, 1));
} finally { await browser.close(); }
