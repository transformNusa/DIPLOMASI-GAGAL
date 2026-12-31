#!/usr/bin/env node
// Pemeriksaan navigasi & simulasi singkat untuk keenam medan.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const arg = (n, d = null) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const maps = arg('maps') ? arg('maps').split(',') : ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const results = [];
for (const id of maps) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
  try {
    await page.goto(`http://127.0.0.1:5190/?autostart=1&map=${id}&forceinput=1&quality=rendah`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await page.waitForTimeout(1200);
    const nav = await page.evaluate(() => {
      const g = window.__dg.engine, nav = g.nav, m = g.map;
      const frees = (team) => m.spawns[team].map((s) => ({ x: +s.x.toFixed(1), z: +s.z.toFixed(1), free: nav.isFreeAt(s.x, s.z) }));
      const start = (team) => m.spawns[team][0];
      const center = { x: 0, z: 0 };
      const pathG = nav.findPath(start('garuda'), center), pathN = nav.findPath(start('naga'), center);
      let freeCells = 0; for (let i = 0; i < nav.blocked.length; i++) if (!nav.blocked[i]) freeCells++;
      // cek keterjangkauan semua hotspot dari spawn pertama naga
      let reached = 0; const fails = [];
      for (const h of m.hotspots) { const p = nav.findPath(start('naga'), { x: h.x, z: h.z }); const end = p[p.length - 1]; if (p.length > 1 && end && Math.hypot(end.x - h.x, end.z - h.z) < 4.5) reached++; else fails.push([h.x, h.z, end ? +Math.hypot(end.x - h.x, end.z - h.z).toFixed(1) : null, p.length]); }
      return { spawnsG: frees('garuda'), spawnsN: frees('naga'), pathG: pathG.length, pathN: pathN.length, freeCells, hotspots: m.hotspots.length, reached, fails: fails.slice(0, 5), colliders: m.colliders.length, bounds: m.bounds };
    });
    await page.waitForTimeout(9000);
    const play = await page.evaluate(() => {
      const g = window.__dg.engine, p = g.player;
      return { fps: Math.round(g.fps), left: +g.timeLeft.toFixed(1), scores: { ...g.scores }, hp: Math.round(p.hp), alive: p.alive, playerPos: [+p.pos.x.toFixed(1), +p.pos.z.toFixed(1)], bots: g.bots.map((b) => ({ n: b.name, t: b.team[0], p: [+b.pos.x.toFixed(1), +b.pos.z.toFixed(1)], st: b.ai.state, alive: b.alive })), calls: g.renderer.info.render.calls };
    });
    results.push({ map: id, nav, play, logs });
  } catch (e) {
    results.push({ map: id, error: String(e?.stack || e), logs });
  }
  await page.close();
}
console.log(JSON.stringify(results, null, 1));
await browser.close();
