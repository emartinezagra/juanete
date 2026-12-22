// Secuencia de desequilibrio y tamaños de pantalla.
import { chromium } from 'playwright';
import { preview } from 'vite';
const srv = await preview({ preview: { port: 4198 }, logLevel: 'error' });
const b = await chromium.launch();
const open = async (w, h, q = '', dsf = 1) => { const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dsf }); pg.on('pageerror', (e) => console.log('ERROR', e.message)); await pg.goto('http://localhost:4198/?debug=1' + q); await pg.waitForTimeout(700); return pg; };
let pg = await open(390, 780, '', 2);
await pg.click('#btn-start');
// Congela en inclinaciones concretas, manteniendo la animación viva
for (const [i, th] of [0.25, 0.5, 0.85, -0.3, -0.6, -0.9].entries()) {
  await pg.evaluate((th) => { juanete.__t && clearInterval(juanete.__t); juanete.__t = setInterval(() => { const p = juanete.world.physics; p.theta = th; p.omega = 0; }, 4); }, th);
  await pg.waitForTimeout(650);
  await pg.screenshot({ path: `tests/shots/lean${i}.png`, clip: { x: 0, y: 220, width: 390, height: 340 } });
}
await pg.close();
pg = await open(390, 780);
await pg.click('#btn-start'); await pg.waitForTimeout(2700);
await pg.evaluate(() => { juanete.autopilot = (w) => { const p = w.physics; if (Math.abs(p.theta) > 0.6) p.theta *= 0.9; const e = p.theta + p.omega * 0.45; return Math.abs(e) < 0.05 ? 0 : e > 0 ? -1 : 1; }; });
let q = 0;
for (const [kind, ms] of [['drop', 1200], ['drop', 1650], ['ball', 900], ['ball', 1250], ['pigeon', 900], ['pigeon', 2300], ['gust', 1500]]) {
  await pg.evaluate((k) => { juanete.world.hazards.start(k, juanete.world.physics); }, kind);
  await pg.waitForTimeout(ms); await pg.screenshot({ path: `tests/shots/haz${q++}.png` });
}
await pg.close();
for (const [n, w, h] of [['se', 375, 553], ['tall', 412, 915], ['desk', 1280, 800], ['mini', 320, 480]]) {
  pg = await open(w, h, '&challenge=127');
  await pg.screenshot({ path: `tests/shots/${n}-a.png` });
  await pg.click('#btn-start'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: `tests/shots/${n}-b.png` });
  await pg.keyboard.down('ArrowRight');
  await pg.waitForSelector('[data-screen=over], [data-screen=record]'); await pg.waitForTimeout(500); if (await pg.isVisible('#btn-name-skip')) await pg.click('#btn-name-skip'); await pg.waitForTimeout(1100);
  await pg.screenshot({ path: `tests/shots/${n}-c.png` });
  await pg.close();
}
await b.close(); await srv.close(); process.exit(0);
