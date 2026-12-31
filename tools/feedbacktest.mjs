import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message + '\n' + (e.stack || '')));
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) logs.push('[console] ' + m.text()); });
const out = (n) => `tools/out/${n}`;
try {
  await page.goto('http://127.0.0.1:5190/?autostart=1&map=kampung&forceinput=1&quality=sedang&qa=1', { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction('window.__appReady === true', null, { timeout: 45000 });
  await page.waitForTimeout(2500);
  // kill pertama -> killfeed, notice, hitmarker
  const r1 = await page.evaluate(() => {
    const g = window.__dg.engine, p = g.player;
    p.pos.set(0.5, 0, 7.5); p.yaw = 0; p.pitch = 0;
    g.camera.position.set(p.pos.x, 1.68, p.pos.z); g.camera.rotation.set(0, 0, 0, 'YXZ'); g.camera.updateMatrixWorld(true);
    const e = g.bots.find((b) => b.team === 'naga' && b.alive);
    const res = g._damageEntity(e, 999, p, { headshot: true, weapon: 'ss2' });
    window.__dg.ui.hitmarker('kill-head');
    window.__dg.ui.damageArc(Math.PI / 2, 20);
    window.__dg.ui.flashDamage(20);
    return { res, victim: e.name, scores: { ...g.scores }, kills: p.stats.kills, hs: p.stats.headshots };
  });
  await page.waitForTimeout(250);
  await page.screenshot({ path: out('feedback-kill.png') });
  // papan skor
  await page.evaluate(() => window.__dg.ui.setScoreboard(true));
  await page.waitForTimeout(150);
  await page.screenshot({ path: out('feedback-scoreboard.png') });
  const sb = await page.evaluate(() => ({ rows: document.querySelectorAll('#sb-rows .sb-row').length, open: document.getElementById('scoreboard').classList.contains('is-open'), text: document.getElementById('sb-score').textContent }));
  await page.evaluate(() => window.__dg.ui.setScoreboard(false));
  // player tumbang -> overlay respawn
  const r2 = await page.evaluate(() => {
    const g = window.__dg.engine, p = g.player, enemy = g.bots.find((b) => b.team === 'naga' && b.alive);
    // pulihkan hp dulu agar pasti tumbang
    g._killEntity(p, enemy, { weapon: 'pm2', headshot: false });
    return { alive: p.alive, respawnIn: +((p.respawnAt - performance.now()) / 1000).toFixed(1), scores: { ...g.scores } };
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: out('feedback-respawn.png') });
  const overlay = await page.evaluate(() => ({ visible: document.getElementById('respawn-overlay').classList.contains('is-visible'), time: document.getElementById('respawn-time').textContent }));
  // akhir babak alami: skor 19 lalu eliminasi terakhir
  const r3 = await page.evaluate(() => {
    const g = window.__dg.engine, p = g.player;
    g._respawnPlayer();
    g.scores.garuda = 19; g.scores.naga = 2;
    const e = g.bots.find((b) => b.team === 'naga' && b.alive);
    g._damageEntity(e, 999, p, { headshot: false, weapon: 'ss2' });
    return { scores: { ...g.scores }, pending: g._pendingEnd, matchOver: g.matchOver, victim: e.name, pKills: p.stats.kills };
  });
  await page.waitForFunction('window.__dg.engine.mode === "result"', null, { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: out('feedback-result-natural.png') });
  const fin = await page.evaluate(() => ({ mode: window.__dg.engine.mode, result: window.__dg.engine.result && { winner: window.__dg.engine.result.winner, scores: window.__dg.engine.result.scores, reason: window.__dg.engine.result.reason, accuracy: window.__dg.engine.result.accuracy, stats: window.__dg.engine.result.stats }, title: document.querySelector('.result-title h2')?.textContent, resultOpen: document.getElementById('result').classList.contains('is-open'), profile: JSON.parse(localStorage.getItem('dg_profile_v1') || '{}') }));
  console.log(JSON.stringify({ r1, sb, r2, overlay, r3, fin, logs }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ error: String(e?.stack || e), logs }, null, 1));
  process.exitCode = 1;
} finally { await browser.close(); }
