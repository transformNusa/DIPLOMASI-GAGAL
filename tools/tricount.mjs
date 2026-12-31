import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
const logs = [];
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
await page.goto('http://127.0.0.1:5190/?autostart=1&map=kampung&forceinput=1&quality=rendah&qa=1', { waitUntil: 'load' });
await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
await page.waitForTimeout(1500);
const info = await page.evaluate(() => {
  const g = window.__dg.engine;
  const tri = (root) => { let t = 0, m = 0; root.traverse((o) => { if (o.isMesh) { m++; const geo = o.geometry; t += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; } }); return { tris: Math.round(t), meshes: m }; };
  const bot = g.bots[0];
  const bots = g.bots.map((b) => ({ name: b.name, ...tri(b.model.group) }));
  const views = Object.fromEntries(Object.entries(g.viewWeapons).map(([k, v]) => [k, tri(v.root)]));
  let mapTris = 0; g.map.root.traverse((o) => { if (o.isMesh) { const geo = o.geometry; mapTris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; } });
  return { bots, views, mapTris: Math.round(mapTris), total: g.renderer.info.render.triangles, calls: g.renderer.info.render.calls };
});
console.log(JSON.stringify({ info, logs }, null, 1));
await browser.close();
