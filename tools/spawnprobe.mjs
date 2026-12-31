import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
for (const [id, pt] of [['pasar', [2.2, 22.8]], ['perkotaan', [2.3, 22.4]], ['industri', [-24.2, -24.2]]]) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  await page.goto(`http://127.0.0.1:5190/?map=${id}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  const r = await page.evaluate(([x, z]) => {
    const g = window.__dg.engine, nav = g.nav; const c = nav.colOf(x), r = nav.rowOf(z); const cx = nav.cellX(c), cz = nav.cellZ(r);
    const hits = g.blocks.filter((b) => { const dx = cx - Math.max(b.minX, Math.min(cx, b.maxX)); const dz = cz - Math.max(b.minZ, Math.min(cz, b.maxZ)); return b.maxY > 0.6 && dx * dx + dz * dz < nav.radius * nav.radius; });
    return { cell: [c, r], center: [cx, cz], hits };
  }, pt);
  console.log(id, JSON.stringify(r));
  await page.close();
}
await browser.close();
