import { chromium } from 'playwright-core';
const args = process.argv.slice(2);
const arg = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const mode = arg('mode', 'default');
const map = arg('map', 'kampung');
const quality = arg('quality', 'sedang');
const w = Number(arg('w', 1280)), h = Number(arg('h', 720));
const weapon = arg('weapon', 'ss2');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
try {
  await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${map}&weapon=${weapon}&forceinput=1&quality=${quality}&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(Number(arg('wait', 5000)));
  const info = await page.evaluate(() => {
    const g = window.__dg.engine; const gl = g.renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { fps: Math.round(g.fps), renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a', scale: +g._resolutionScale.toFixed(2), pixelRatio: +g.renderer.getPixelRatio().toFixed(2), calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, timeLeft: +g.timeLeft.toFixed(1), mode: g.mode, scores: { ...g.scores }, bots: g.bots.map((b) => b.ai.state + ':' + b.pos.x.toFixed(0) + ',' + b.pos.z.toFixed(0)).join(' ') };
  });
  if (arg('shot')) await page.screenshot({ path: arg('shot') });
  console.log(JSON.stringify({ map, quality, w, h, info, logs }, null, 1));
} catch (e) { console.log(JSON.stringify({ map, quality, error: String(e?.stack || e), logs }, null, 1)); }
await browser.close();
