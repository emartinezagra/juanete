// Capturas para revisar el aspecto. Uso: npm run build && node scripts/shots.mjs
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
mkdirSync('tests/shots', { recursive: true });
const srv = await preview({ preview: { port: 4199 }, logLevel: 'error' });
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
pg.on('pageerror', (e) => console.log('ERROR', e.message));
pg.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
const shot = (n) => pg.screenshot({ path: `tests/shots/${n}.png` });
await pg.goto('http://localhost:4199/?debug=1');
await pg.waitForTimeout(1500); await shot('1-menu');
await pg.goto('http://localhost:4199/?debug=1&challenge=127');
await pg.waitForTimeout(900); await shot('2-reto');
await pg.click('#btn-start');
await pg.evaluate(() => { juanete.autopilot = (w) => { const p = w.physics, e = p.theta + p.omega * 0.45 + (w.obstacles.next(p.x)?.x - p.x < 0.6 ? 0.1 : 0); return Math.abs(e) < 0.05 ? 0 : e > 0 ? -1 : 1; }; });
await pg.waitForTimeout(1500); await shot('3-inicio');
// Avanza la simulación deprisa hasta cada punto
const skip = (x) => pg.evaluate((x) => { const w = juanete.world; for (let i = 0; i < 2e5 && w.physics.x < x && !w.physics.fallen; i++) for (const e of w.step(juanete.autopilot(w))) juanete.handle(e); return w.physics.x; }, x);
let n = 4;
for (const x of [22.5, 34, 45, 58, 70, 90, 118, 130]) { console.log(x, await skip(x)); await pg.waitForTimeout(500); await shot(`${n++}-m${x}`); }
await pg.evaluate(() => { juanete.autopilot = (w) => (w.physics.theta > 0.45 ? 0 : 1); });
await pg.waitForTimeout(550); await shot(`${n++}-peligro`);
await pg.waitForTimeout(700); await shot(`${n++}-cae`);
await pg.waitForSelector('[data-screen=over], [data-screen=record]'); await pg.waitForTimeout(500); if (await pg.isVisible('#btn-name-skip')) await pg.click('#btn-name-skip'); await pg.waitForTimeout(1200); await shot(`${n++}-fin`);
console.log(decodeURIComponent(await pg.getAttribute('#btn-share', 'href')));
await b.close(); await srv.close(); process.exit(0);
