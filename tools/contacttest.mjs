// Mengukur kapan kontak pertama terjadi saat pemain diam di spawn (tidak boleh instan, tidak boleh terlalu lama).
import { chromium } from 'playwright-core';
const maps = process.argv.includes('--maps') ? process.argv[process.argv.indexOf('--maps') + 1].split(',') : ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
const out = [];
for (const map of maps) {
  const logs = [];
  page.removeAllListeners('pageerror'); page.removeAllListeners('console');
  page.on('pageerror', (e) => logs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push(m.text()); });
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${map}&forceinput=1&quality=rendah&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  const t0 = Date.now();
  let first = null, snap = null;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(500);
    snap = await page.evaluate(() => { const g = window.__dg.engine; return { scores: { ...g.scores }, elapsed: +g.elapsed.toFixed(1), fps: Math.round(g.fps), bots: g.bots.map((b) => ({ t: b.team[0], z: +b.pos.z.toFixed(1), st: b.ai.state })) }; });
    if (!first && (snap.scores.garuda + snap.scores.naga) > 0) { first = { wallSec: +((Date.now() - t0) / 1000).toFixed(1), elapsed: snap.elapsed, scores: snap.scores }; break; }
    if (snap.elapsed > 26) break;
  }
  out.push({ map, firstContact: first, last: snap, logs });
  console.log(map, 'first', first ? JSON.stringify(first) : 'none', 'elapsed', snap?.elapsed, 'fps', snap?.fps);
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
