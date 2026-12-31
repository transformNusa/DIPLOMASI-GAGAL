#!/usr/bin/env node
// Benchmark skenario tempur: pemain maju ke tengah lalu menembak terus selama beberapa detik.
import { chromium } from 'playwright-core';
const args = process.argv.slice(2);
const arg = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const map = arg('map', 'kampung'); const quality = arg('quality', 'sedang'); const w = Number(arg('w', 1440)), h = Number(arg('h', 900));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
try {
  await page.goto(`http://127.0.0.1:5190/?autostart=1&forceinput=1&quality=${quality}&weapon=ss2&qa=1&map=${map}`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__ts = []; const tick = (t) => { window.__ts.push(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.evaluate(() => { const g = window.__dg.engine, p = g.player; g.forceInput = true; p.pos.set(0, 0, 15); p.yaw = 0; p.pitch = 0; g.camera.position.set(0, 1.68, 15); g.camera.rotation.set(0, 0, 0, 'YXZ'); g.camera.updateMatrixWorld(true); g.input.keys.add('KeyW'); });
  await page.waitForTimeout(3200);
  await page.evaluate(() => { const g = window.__dg.engine; g.input.keys.delete('KeyW'); g.input.fireHeld = true; g.input.triggerReady = true; });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__dg.engine._throwGrenade(performance.now()); });
  await page.waitForTimeout(5000);
  const info = await page.evaluate(() => {
    const g = window.__dg.engine, p = g.player;
    const ts = window.__ts || []; const now = performance.now(); const recent = ts.filter((t) => t > now - 4000);
    const rafFps = recent.length > 2 ? Math.round(((recent.length - 1) * 1000) / (recent[recent.length - 1] - recent[0])) : 0;
    return { fps: Math.round(g.fps), rafFps, frames4s: recent.length, scale: +g._resolutionScale.toFixed(2), calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, timeLeft: +g.timeLeft.toFixed(1), scores: { ...g.scores }, playerHp: Math.round(p.hp), alive: p.alive, stats: { shots: p.stats.shots, kills: p.stats.kills, deaths: p.stats.deaths }, decals: g.effects.decals.length, botsInCombat: g.bots.filter((b) => b.ai.state === 'combat').length };
  });
  await page.evaluate(() => { window.__dg.engine.input.fireHeld = false; });
  console.log(JSON.stringify({ map, quality, info, logs }, null, 1));
} catch (e) { console.log(JSON.stringify({ map, quality, error: String(e?.stack || e), logs }, null, 1)); process.exitCode = 1; }
await browser.close();
