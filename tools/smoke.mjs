#!/usr/bin/env node
// Smoke test mandiri: build → server statis sementara → uji alur menu, briefing, tempur, jeda, hasil.
// Jalankan: node tools/smoke.mjs   (butuh Google Chrome terpasang)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const log = (...a) => console.log(...a);

if (!process.argv.includes('--no-build')) {
  log('• Membangun bundle produksi…');
  execFileSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build'], { cwd: root, stdio: 'ignore' });
}
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('dist/index.html tidak ditemukan'); process.exit(1); }

const server = http.createServer((req, res) => {
  try {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (rel === '/') rel = '/index.html';
    let file = path.normalize(path.join(dist, rel));
    if (!file.startsWith(dist)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(500); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errors = [];
const warnings = [];
const results = [];
const check = (name, cond, extra = '') => { results.push({ name, ok: !!cond, extra }); log(`${cond ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`); if (!cond) errors.push('GAGAL: ' + name + (extra ? ' — ' + extra : '')); };
async function attach(page, tag) {
  page.on('pageerror', (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) errors.push(`[${tag}] console: ${m.text()}`);
    else if (m.type() === 'warning' && !/GPU stall|GL Driver|PCFSoft/.test(m.text())) warnings.push(`[${tag}] ${m.text()}`);
  });
}

try {
  /* ---------------- Alur utama ---------------- */
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await attach(page, 'alur');
  await page.goto(`${base}/?map=kampung&qa=1`, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  check('Aplikasi termuat', await page.evaluate(() => !!window.__dg?.engine && window.__dg.engine.mapLoaded));
  check('Menu utama tampil dengan 6 medan', await page.evaluate(() => document.getElementById('menu').classList.contains('is-active') && document.querySelectorAll('.map-card').length === 6));
  await page.screenshot({ path: path.join(root, 'tools/out/smoke-menu.png') });
  await page.click('[data-action="open-briefing"]');
  await page.waitForTimeout(150);
  check('Briefing terbuka', await page.evaluate(() => document.getElementById('briefing').classList.contains('is-open')));
  await page.click('.loadout-card[data-weapon="pm2"]');
  await page.click('.diff-btn[data-diff="veteran"]');
  await page.click('[data-action="start-match"]');
  await page.waitForFunction('window.__dg.engine.mode === "playing"', null, { timeout: 15000 });
  const started = await page.evaluate(() => { const g = window.__dg.engine, p = g.player; return { diff: g.difficulty.id, primary: p.primaryId, weapon: p.weaponId, bots: g.bots.length, hud: document.getElementById('hud').classList.contains('is-active'), menu: document.getElementById('menu').classList.contains('is-active'), locked: g._locked }; });
  check('Operasi dimulai dengan senjata & kesulitan pilihan', started.diff === 'veteran' && started.primary === 'pm2' && started.weapon === 'pm2', `diff=${started.diff}, weapon=${started.weapon}`);
  check('HUD aktif, menu tersembunyi, 7 bot hadir', started.hud && !started.menu && started.bots === 7, `bots=${started.bots}, pointerLock=${started.locked}`);
  const before = await page.evaluate(() => { const g = window.__dg.engine; g.forceInput = true; g.input.fireHeld = true; g.input.triggerReady = true; return { mag: g.player.weapons[g.player.weaponId].mag, shots: g.player.stats.shots }; });
  let after = null;
  for (let i = 0; i < 14; i++) {
    await page.waitForTimeout(180);
    after = await page.evaluate(() => { const g = window.__dg.engine; return { mag: g.player.weapons[g.player.weaponId].mag, shots: g.player.stats.shots, nextFire: g.player.nextFire, reloading: g.player.reloading }; });
    if (after.mag < before.mag) break;
  }
  await page.evaluate(() => { const g = window.__dg.engine; g.input.fireHeld = false; g.input.triggerReady = false; });
  check('Menembak mengurangi amunisi & mencatat tembakan', after.mag < before.mag && after.shots > before.shots, `mag ${before.mag} → ${after.mag}`);
  // Ganti senjata ke pistol & kembali
  await page.evaluate(() => window.__dg.engine._switchWeapon('g2', 'sidearm'));
  await page.waitForTimeout(700);
  const side = await page.evaluate(() => window.__dg.engine.player.weaponId);
  check('Ganti ke senjata sekunder berfungsi', side === 'g2', side);
  // Eliminasi lawan → skor & killfeed
  const kill = await page.evaluate(() => { const g = window.__dg.engine, p = g.player, e = g.bots.find((b) => b.team === 'naga' && b.alive); const res = g._damageEntity(e, 999, p, { headshot: true, weapon: 'pm2' }); return { res, score: g.scores.garuda, feed: document.querySelectorAll('#killfeed .kf-row').length }; });
  check('Eliminasi menambah skor tim & killfeed', kill.res.killed && kill.score === 1 && kill.feed >= 1, `skor=${kill.score}`);
  // Jeda & lanjut
  await page.evaluate(() => window.__dg.engine.pause());
  await page.waitForTimeout(200);
  check('Jeda menampilkan panel jeda', await page.evaluate(() => window.__dg.engine.paused && document.getElementById('pause').classList.contains('is-open')));
  await page.click('[data-action="pause-resume"]');
  await page.waitForTimeout(500);
  check('Lanjutkan operasi menutup panel jeda', await page.evaluate(() => !window.__dg.engine.paused && !document.getElementById('pause').classList.contains('is-open')));
  // Jeda → keluar ke menu
  await page.evaluate(() => window.__dg.engine.pause());
  await page.waitForTimeout(150);
  await page.click('[data-action="pause-quit"]');
  await page.waitForFunction('window.__dg.engine.mode === "menu"', null, { timeout: 8000 });
  check('Keluar ke menu membersihkan HUD & mengembalikan menu', await page.evaluate(() => !document.getElementById('hud').classList.contains('is-active') && document.getElementById('menu').classList.contains('is-active')));
  // Deploy cepat → paksa kemenangan → hasil → kembali ke menu
  await page.click('[data-action="quick-start"]');
  await page.waitForFunction('window.__dg.engine.mode === "playing"', null, { timeout: 10000 });
  await page.evaluate(() => window.__dg.debug.win());
  await page.waitForFunction('window.__dg.engine.mode === "result"', null, { timeout: 8000 });
  const result = await page.evaluate(() => ({ open: document.getElementById('result').classList.contains('is-open'), title: document.querySelector('.result-title h2')?.textContent, winner: window.__dg.engine.result?.winner, profile: JSON.parse(localStorage.getItem('dg_profile_v1') || '{}') }));
  check('Layar hasil tampil & profil tersimpan', result.open && result.title === 'KEMENANGAN' && result.winner === 'garuda' && result.profile.matches >= 1, `title=${result.title}, matches=${result.profile.matches}`);
  await page.screenshot({ path: path.join(root, 'tools/out/smoke-result.png') });
  await page.click('[data-action="result-menu"]');
  await page.waitForFunction('window.__dg.engine.mode === "menu"', null, { timeout: 8000 });
  check('Kembali ke menu dari layar hasil', await page.evaluate(() => document.getElementById('menu').classList.contains('is-active')));
  await page.close();

  /* ---------------- Pemeriksaan keenam medan ---------------- */
  for (const id of ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri']) {
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
    await attach(p, id);
    await p.goto(`${base}/?autostart=1&map=${id}&forceinput=1&quality=rendah&qa=1`, { waitUntil: 'load', timeout: 45000 });
    await p.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
    await p.waitForTimeout(700);
    const info = await p.evaluate(() => {
      const g = window.__dg.engine, nav = g.nav, m = g.map;
      const spawnsFree = [...m.spawns.garuda, ...m.spawns.naga].every((s) => nav.isFreeAt(s.x, s.z));
      const canG = nav.findPath(m.spawns.garuda[0], { x: 0, z: 0 }).length > 1, canN = nav.findPath(m.spawns.naga[0], { x: 0, z: 0 }).length > 1;
      return { map: g.mapId, playing: g.mode === 'playing', bots: g.bots.length, spawnsFree, canG, canN, calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, hud: document.getElementById('hud').classList.contains('is-active') };
    });
    check(`Medan ${id}: bot, HUD, spawn, & jalur tengah valid`, info.map === id && info.playing && info.bots === 7 && info.spawnsFree && info.canG && info.canN && info.hud, `draw=${info.calls}, tri=${info.tris}`);
    if (id === 'industri') await p.screenshot({ path: path.join(root, 'tools/out/smoke-industri.png') });
    await p.close();
  }
} catch (err) {
  errors.push('Pengecualian: ' + (err?.stack || err));
  log('✗ Pengecualian:', err?.message || err);
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}

const failed = results.filter((r) => !r.ok).length;
log(`\n${failed === 0 && errors.length === 0 ? 'LULUS' : 'GAGAL'} — ${results.length - failed}/${results.length} pemeriksaan, ${errors.length} kesalahan, ${warnings.length} peringatan.`);
if (warnings.length) log('Peringatan:', warnings.slice(0, 5));
if (errors.length) { log('Kesalahan:'); for (const e of errors.slice(0, 12)) log(' - ' + e); }
process.exit(failed === 0 && errors.length === 0 ? 0 : 1);
