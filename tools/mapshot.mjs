import { chromium } from 'playwright-core';
import path from 'node:path';
const maps = ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const states = [];
for (const id of maps) {
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${id}&forceinput=1&quality=sedang&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(3200);
  await page.screenshot({ path: path.resolve(`tools/out/hud-${id}.png`) });
  states.push(await page.evaluate(() => { const g = window.__dg.engine, p = g.player; return { map: g.mapId, mode: g.mode, pos: p ? [+p.pos.x.toFixed(1), +p.pos.z.toFixed(1)] : null, calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, fps: Math.round(g.fps) }; }));
}
console.log(JSON.stringify({ states, logs }, null, 1));
await browser.close();
