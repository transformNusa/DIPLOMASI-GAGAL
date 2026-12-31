// Capture hip & ADS views for all five weapons (QA viewmodel).
import { chromium } from 'playwright-core';
import path from 'node:path';
const args = process.argv.slice(2);
const arg = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const outDir = path.resolve('tools/out');
const weapons = arg('weapons') ? arg('weapons').split(',') : ['ss2', 'pm2', 'spr2', 'mag4', 'g2'];
const WIDTH = Number(arg('w', 1280)), HEIGHT = Number(arg('h', 720));
const MAP = arg('map', 'kampung'), QUALITY = arg('quality', 'rendah'), TAG = arg('tag', '');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
for (const w of weapons) {
  const primary = w === 'g2' ? 'ss2' : w;
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${MAP}&weapon=${primary}&forceinput=1&quality=${QUALITY}&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(1400);
  await page.evaluate((weapon) => { const g = window.__dg.engine; g.forceInput = true; g.input.keys.clear(); g.player.pitch = -0.03; g.player.yaw = 0; if (weapon === 'g2') g._switchWeapon('g2', 'sidearm'); }, w);
  if (w === 'g2') await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(outDir, `weapon-${w}${TAG}-hip.png`) });
  await page.evaluate(() => { const g = window.__dg.engine; g.input.ads = true; g.player.adsBlend = 1; g._updateCamera(0.016, performance.now()); g._updateViewmodel(0.016, performance.now()); g._render(); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `weapon-${w}${TAG}-ads.png`) });
}
console.log(JSON.stringify({ ok: logs.length === 0, logs }, null, 1));
await browser.close();
