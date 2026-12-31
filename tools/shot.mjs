#!/usr/bin/env node
// Screenshot map preview via Chrome headless (Playwright).
// Pemakaian:
//   node tools/shot.mjs --map kampung --out tools/out/kampung.png
//   node tools/shot.mjs --map kampung --out tools/out/kampung-2.png --cam "0,8,20" --look "0,2,-5" --w 1600 --h 900
//   node tools/shot.mjs --url "http://127.0.0.1:5173/?autostart=1" --out tools/out/game.png --wait-ms 6000
// Butuh dev server di http://127.0.0.1:5173 (npm run dev) atau --base <url>.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
function arg(name, def = null) {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
}
const hasFlag = (n) => args.includes('--' + n);

const map = arg('map', 'kampung');
const out = arg('out', `tools/out/${map}.png`);
const width = Number(arg('w', 1440));
const height = Number(arg('h', 900));
const base = arg('base', process.env.DEV_URL || 'http://127.0.0.1:5190');
const waitMs = Number(arg('wait-ms', 900));
const cam = arg('cam', '');
const look = arg('look', '');
const fov = arg('fov', '');
const urlArg = arg('url', '');
const query = [];
if (cam) query.push('cam=' + cam);
if (look) query.push('look=' + look);
if (fov) query.push('fov=' + fov);
let url = urlArg || `${base}/preview.html?map=${encodeURIComponent(map)}${query.length ? '&' + query.join('&') : ''}`;
if (url.startsWith('/')) url = base + url;

const outPath = path.resolve(out);
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: !hasFlag('headed'),
  args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (msg) => { if (['error', 'warning'].includes(msg.type())) logs.push(`[${msg.type()}] ${msg.text()}`); });
page.on('pageerror', (err) => logs.push('[pageerror] ' + err.message));
try {
  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  const marker = urlArg ? 'window.__appReady === true' : 'window.__previewReady === true';
  try {
    await page.waitForFunction(marker, null, { timeout: 30000 });
  } catch {
    const err = await page.evaluate(() => window.__previewError || window.__bootError || document.getElementById('info')?.textContent || '').catch(() => '');
    logs.push('[timeout] marker tidak muncul. ' + err);
  }
  if (hasFlag('click')) {
    const sel = arg('click');
    await page.click(sel, { timeout: 5000 }).catch((e) => logs.push('[click] ' + e.message));
  }
  await page.waitForTimeout(waitMs);
  await page.screenshot({ path: outPath });
  const meta = await page.evaluate(() => ({ title: document.title, preview: window.__preview ? { colliders: window.__preview.map.colliders.length } : null, app: !!window.__appReady })).catch(() => ({}));
  console.log(JSON.stringify({ ok: true, out: outPath, url, meta, logs: logs.slice(0, 20) }, null, 1));
} catch (err) {
  console.log(JSON.stringify({ ok: false, out: outPath, url, error: String(err.message || err), logs: logs.slice(0, 30) }, null, 1));
  process.exitCode = 1;
} finally {
  await browser.close();
}
