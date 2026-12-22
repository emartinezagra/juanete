// Capturas de cada escenario con todos sus obstáculos y sustos. Uso: npm run build && node scripts/shots-scenes.mjs
import { chromium } from 'playwright';
import { preview } from 'vite';
const srv = await preview({ preview: { port: 4195 }, logLevel: 'error' });
const b = await chromium.launch();
for (const scene of (process.argv[2] ?? 'bar,concert,clinic,xmas,village').split(',')) {
  const pg = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: Number(process.env.DSF ?? 1) });
  pg.on('pageerror', (e) => console.log('ERROR', e.message));
  await pg.goto('http://localhost:4195/?debug'); await pg.waitForTimeout(500);
  await pg.click('#btn-start');
  await pg.evaluate((scene) => {
    const w = juanete.world; w.stages.order = ['street', scene, scene, scene];
    juanete.autopilot = (w) => { w.physics.theta *= 0.97; w.physics.omega *= 0.97; return 0; };
    window.jump = (x) => { const p = w.physics; w.obstacles.nextX = 1e9; const d = x - p.x; p.x = x; for (const f of p.feet) { f.x += d; f.from += d; } juanete.scenery.follow(w, 0.016, true); juanete.scenery.camX = x; };
    jump(23.6);
  }, scene);
  await pg.waitForTimeout(500); await pg.screenshot({ path: `tests/shots/${scene}-0.png` });
  await pg.waitForTimeout(1200); await pg.screenshot({ path: `tests/shots/${scene}-1.png` });
  await pg.evaluate(() => { jump(58); let x = 58.9; juanete.world.obstacles.list = []; for (const k of ['pothole', 'tile', 'curb']) { juanete.world.obstacles.add(k, x); x += 0.95; } juanete.ui.hideToast(); });
  await pg.waitForTimeout(150); await pg.screenshot({ path: `tests/shots/${scene}-2.png` });
  await pg.evaluate(() => { jump(70); juanete.world.obstacles.list = []; juanete.world.obstacles.add('bump', 71); juanete.world.obstacles.add('banana', 72); juanete.world.hazards.start('ball', juanete.world.physics); });
  await pg.waitForTimeout(950); await pg.screenshot({ path: `tests/shots/${scene}-3.png` });
  await pg.evaluate(() => { juanete.world.hazards.start('drop', juanete.world.physics); });
  await pg.waitForTimeout(1330); await pg.screenshot({ path: `tests/shots/${scene}-4.png` });
  await pg.evaluate(() => { juanete.autopilot = () => 1; }); await pg.waitForSelector('[data-screen=over], [data-screen=record]'); await pg.waitForTimeout(500); if (await pg.isVisible('#btn-name-skip')) await pg.click('#btn-name-skip'); await pg.waitForTimeout(1200); await pg.screenshot({ path: `tests/shots/${scene}-5.png` });
  await pg.close();
}
await b.close(); await srv.close(); process.exit(0);
