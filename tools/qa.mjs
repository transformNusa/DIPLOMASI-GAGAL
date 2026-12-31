#!/usr/bin/env node
// QA otomatis DIPLOMASI GAGAL via Chrome headless (Playwright).
// Mode:
//   node tools/qa.mjs --mode flow --map kampung --out tools/out
//   node tools/qa.mjs --mode auto --map industri --out tools/out
//   node tools/qa.mjs --mode full --out tools/out
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const mode = arg('mode', 'flow');
const map = arg('map', 'kampung');
const width = Number(arg('w', 1440)), height = Number(arg('h', 900));
const base = arg('base', 'http://127.0.0.1:5190');
const outDir = path.resolve(arg('out', 'tools/out'));
fs.mkdirSync(outDir, { recursive: true });
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  channel: 'chrome', headless: !flag('headed'),
  args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
const errors = () => logs.filter((x) => x.startsWith('[error]') || x.startsWith('[pageerror]'));
const shot = async (name) => { const p = path.join(outDir, name); await page.screenshot({ path: p }); return p; };
const state = () => page.evaluate(() => {
  const g = window.__dg?.engine, p = g?.player;
  return p ? {
    mode: g.mode, paused: g.paused, mapId: g.mapId, locked: g._locked, fps: Math.round(g.fps),
    pos: [Number(p.pos.x.toFixed(2)), Number(p.pos.z.toFixed(2))], hp: Math.round(p.hp), alive: p.alive, weapon: p.weaponId,
    ammo: p.weapons?.[p.weaponId]?.mag, bots: g.bots.map((b) => ({ n: b.name, t: b.team, hp: Math.round(b.hp), alive: b.alive, st: b.ai.state, pos: [Number(b.pos.x.toFixed(1)), Number(b.pos.z.toFixed(1))], tgt: b.ai.target?.name || null })),
    scores: { ...g.scores }, timeLeft: Number(g.timeLeft.toFixed(1)), stats: { ...p.stats }, kills: g.el?.killfeed?.children?.length || 0,
    calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles,
  } : { mode: g?.mode, mapId: g?.mapId, noPlayer: true };
});
const result = { mode, map, logs: [], screenshots: [], states: [] };

try {
  if (mode === 'auto') {
    await page.goto(`${base}/?autostart=1&map=${map}&forceinput=1`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await delay(Number(arg('wait', 3200)));
    result.screenshots.push(await shot(`auto-${map}.png`));
    result.states.push(await state());
    // gerak & tembak singkat untuk memancing AI
    await page.evaluate(() => { const g = window.__dg.engine; g.forceInput = true; g.input.keys.add('KeyW'); });
    await delay(1200);
    await page.evaluate(() => { const g = window.__dg.engine; g.input.keys.delete('KeyW'); g.input.fireHeld = true; g.input.triggerReady = true; });
    await delay(700);
    await page.evaluate(() => { const g = window.__dg.engine; g.input.fireHeld = false; g.input.triggerReady = false; });
    await delay(2500);
    result.screenshots.push(await shot(`auto-${map}-action.png`));
    result.states.push(await state());
    if (flag('long')) {
      await delay(Number(arg('long', 8000)));
      result.screenshots.push(await shot(`auto-${map}-long.png`));
      result.states.push(await state());
    }
  } else if (mode === 'flow') {
    await page.goto(`${base}/?map=${map}`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await delay(1500);
    result.screenshots.push(await shot('qa-01-menu.png'));
    await page.click('[data-action="open-briefing"]');
    await delay(450);
    result.screenshots.push(await shot('qa-02-briefing.png'));
    await page.click('.loadout-card[data-weapon="pm2"]');
    await page.click('.diff-btn[data-diff="veteran"]');
    await delay(700);
    result.screenshots.push(await shot('qa-03-briefing-selected.png'));
    await page.click('[data-action="start-match"]');
    await delay(1600);
    await page.evaluate(() => { window.__dg.engine.forceInput = true; });
    await delay(1800);
    result.screenshots.push(await shot('qa-04-hud.png'));
    result.states.push(await state());
  } else if (mode === 'full') {
    await page.goto(`${base}/?map=kampung`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await delay(1200);
    await page.click('[data-action="open-briefing"]');
    await delay(400);
    await page.screenshot({ path: path.join(outDir, 'full-briefing.png') });
    // pengaturan dari briefing ditutup dulu
    await page.click('.close-btn[data-action="close-briefing"]');
    await delay(250);
    await page.click('[data-action="open-settings"]');
    await delay(1100);
    result.screenshots.push(await shot('full-settings.png'));
    await page.click('.close-btn[data-action="close-settings"]');
    await delay(200);
    // pilih sawah, tunggu muat
    await page.click('.map-card[data-map="sawah"]');
    await page.waitForFunction(() => window.__dg.engine.mapId === 'sawah' && window.__dg.engine.mode === 'menu', null, { timeout: 20000 });
    await delay(1200);
    result.screenshots.push(await shot('full-menu-sawah.png'));
    await page.click('[data-action="quick-start"]');
    await delay(1500);
    await page.evaluate(() => { window.__dg.engine.forceInput = true; });
    await delay(1100);
    result.screenshots.push(await shot('full-hud-sawah.png'));
    // pause
    await page.evaluate(() => window.__dg.engine.pause());
    await delay(300);
    result.screenshots.push(await shot('full-pause.png'));
    result.states.push(await state());
    await page.click('[data-action="pause-settings"]');
    await delay(1100);
    await page.screenshot({ path: path.join(outDir, 'full-settings-paused.png') });
    await page.click('.close-btn[data-action="close-settings"]');
    await page.click('[data-action="pause-resume"]');
    await delay(700);
    // paksa kemenangan untuk menguji layar hasil
    await page.evaluate(() => window.__dg.debug.win());
    await delay(1100);
    result.screenshots.push(await shot('full-result-win.png'));
    result.states.push(await state());
    await page.click('[data-action="result-menu"]');
    await delay(700);
    result.screenshots.push(await shot('full-menu-return.png'));
    result.states.push(await state());
  } else if (mode === 'maps') {
    for (const id of ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri']) {
      await page.goto(`${base}/?map=${id}`, { waitUntil: 'load', timeout: 45000 });
      await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
      await delay(1000);
      result.screenshots.push(await shot(`map-${id}-menu.png`));
      await page.goto(`${base}/?autostart=1&map=${id}&forceinput=1`, { waitUntil: 'load', timeout: 45000 });
      await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
      await delay(2800);
      result.screenshots.push(await shot(`map-${id}-hud.png`));
      result.states.push({ map: id, ...(await state()) });
    }
  }
} catch (err) {
  logs.push('[script-error] ' + (err?.stack || err));
  try { result.screenshots.push(await shot('qa-error.png')); } catch { /* abaikan */ }
}
result.logs = logs;
result.errors = errors();
result.ok = result.errors.length === 0;
console.log(JSON.stringify(result, null, 1));
await browser.close();
if (!result.ok) process.exitCode = 1;
