// Partidas completas en un móvil emulado, con toques reales. Uso: npm run test:e2e
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';
import * as api from '../api/juego.js';
import { fakeRedis } from './fake-redis.ts';

const PORT = 4196;
const srv = await preview({ preview: { port: PORT }, logLevel: 'error' });
const base = `http://localhost:${PORT}/`;
const browser = await chromium.launch();
const errors = [];
let failed = 0;
async function check(name, device, fn) {
  const ctx = await browser.newContext({ ...devices[device], defaultBrowserType: undefined, locale: 'es-ES' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  try { await fn(page, ctx); console.log(`✔ ${name} [${device}]`); } catch (e) { failed++; console.log(`✖ ${name} [${device}]\n  ${e.message}`); }
  await ctx.close();
}
const screen = (p) => p.getAttribute('#app', 'data-screen');
const ended = (p) => p.waitForSelector('[data-screen=over], [data-screen=record]', { timeout: 30000 });
/** Espera a la pantalla final; si es récord, pasa antes por la caja del nombre. */
const over = async (p, name) => {
  await ended(p);
  if ((await screen(p)) === 'record') { await p.waitForTimeout(500); if (name) { await p.fill('#name', name); await p.click('#record-box .big'); } else await p.click('#btn-name-skip'); }
  await p.waitForSelector('[data-screen=over]');
};
const shareText = async (p) => new URL(await p.getAttribute('#btn-share', 'href')).searchParams.get('text');
async function touch(page) {
  const cdp = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize();
  const pts = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [...pts.values()] });
  return {
    down: (side) => { pts.set(side, { x: side < 0 ? width * 0.25 : width * 0.75, y: height * 0.88, id: side < 0 ? 1 : 2 }); return send('touchStart'); },
    up: () => { pts.clear(); return send('touchEnd'); },
  };
}

await check('empieza con un toque y sin scroll ni zoom', 'iPhone 13', async (p) => {
  await p.goto(base);
  assert.ok(await p.isVisible('text=Juanete acaba de operarse los pies'));
  await p.tap('#btn-start');
  assert.equal(await screen(p), 'play');
  const s = await p.evaluate(() => { window.scrollTo(0, 500); const e = document.scrollingElement; return [e.scrollTop, e.scrollHeight - innerHeight, e.scrollWidth - innerWidth]; });
  assert.deepEqual(s, [0, 0, 0]);
});

await check('los botones táctiles inclinan a Juanete hacia su lado', 'Pixel 7', async (p) => {
  for (const side of [-1, 1]) {
    await p.goto(`${base}?debug`);
    await p.tap('#btn-start');
    const t = await touch(p);
    await t.down(side);
    await p.waitForTimeout(650);
    const th = await p.evaluate(() => juanete.world.physics.theta);
    assert.ok(await p.evaluate((s) => document.getElementById(s < 0 ? 'btn-left' : 'btn-right').classList.contains('down'), side));
    await t.up();
    await p.waitForTimeout(50);
    assert.equal(await p.evaluate(() => juanete.input.dir), 0);
    assert.ok(th * side > 0.1, `lado ${side}: ${th}`);
  }
});

await check('con pulsaciones reales se puede jugar y pasar de 25 m', 'iPhone 13', async (p) => {
  await p.goto(`${base}?debug`);
  await p.tap('#btn-start');
  const t = await touch(p);
  let cur = 0;
  let d = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const s = await p.evaluate(() => ({ e: juanete.world.physics.theta + juanete.world.physics.omega * 0.4, d: juanete.world.distance, f: juanete.world.physics.fallen }));
    d = s.d;
    if (s.f || d > 26) break;
    const want = Math.abs(s.e) < 0.07 ? 0 : s.e > 0 ? -1 : 1;
    if (want !== cur) { if (cur) await t.up(); if (want) await t.down(want); cur = want; }
    await p.waitForTimeout(40);
  }
  assert.ok(d > 25, `se quedó en ${d.toFixed(1)} m`);
});

await check('caída, resultado, récord persistente y reintento', 'iPhone SE', async (p) => {
  await p.goto(base);
  await p.tap('#btn-start');
  const t = await touch(p);
  await t.down(1);
  await over(p);
  await t.up();
  await p.waitForTimeout(1200);
  const m = Number(await p.textContent('#over-m'));
  assert.ok(m >= 0 && m < 10);
  assert.ok(await p.isVisible('#over-local'), 'en local debe avisar de que el enlace no sirve');
  assert.ok((await p.textContent('#over-comment')).length > 10);
  // Todo cabe en pantalla
  for (const id of ['#over-m', '#btn-share', '#btn-retry']) {
    const b = await p.locator(id).boundingBox();
    const v = p.viewportSize();
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height, `${id} se sale`);
  }
  const best = await p.evaluate(() => localStorage.getItem('juanete.record'));
  assert.equal(Number(best ?? 0), m);
  await p.tap('#btn-retry');
  assert.equal(await screen(p), 'play');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('juanete.record', '88'); });
  await p.reload();
  await p.tap('#btn-start');
  assert.equal(await p.textContent('#best'), 'Récord 88 m');
});

await check('el botón abre WhatsApp con el mensaje', 'Pixel 7', async (p, ctx) => {
  await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  await p.goto(base);
  await p.tap('#btn-start');
  await p.keyboard.down('ArrowRight');
  await over(p);
  await p.waitForTimeout(600);
  await p.tap('#btn-share');
  assert.equal(await screen(p), 'who', 'sin nombre, pregunta quién reta');
  await p.waitForTimeout(500); await p.screenshot({ path: 'tests/shots/quien.png' });
  await p.fill('#who-name', 'Gabino');
  const [popup] = await Promise.all([ctx.waitForEvent('page'), p.tap('#who-box .big')]);
  await popup.waitForLoadState();
  const u = new URL(popup.url());
  assert.equal(u.host, 'wa.me');
  assert.ok(u.searchParams.get('text').startsWith('Gabino te reta a Juanete\n') && u.searchParams.get('text').includes(base));
  assert.equal(await screen(p), 'over');
  const [again] = await Promise.all([ctx.waitForEvent('page'), p.tap('#btn-share')]);
  assert.equal(new URL(again.url() === 'about:blank' ? (await again.waitForURL(/wa\.me/), again.url()) : again.url()).host, 'wa.me', 'con nombre no vuelve a preguntar');
  await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.tap('#btn-start'); await p.keyboard.down('ArrowRight'); await over(p); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(600);
  await p.tap('#btn-share'); await p.waitForTimeout(500);
  const [anon] = await Promise.all([ctx.waitForEvent('page'), p.tap('#btn-who-skip')]);
  await anon.waitForLoadState();
  assert.ok(new URL(anon.url()).searchParams.get('text').startsWith('Te reto a Juanete\n'));
});

await check('cadena de retos: A reta, B pierde, C gana, D recibe la nueva marca', 'iPhone 13', async (p) => {
  const finishAt = async (d) => {
    await p.evaluate((d) => { juanete.world.distance = d; juanete.world.physics.theta = 1.1; }, d);
    await over(p);
    const text = await shareText(p);
    return { text, link: text.match(/https?:\S+/)[0] };
  };
  const enter = async (url) => { await p.goto(url + (url.includes('?') ? '&' : '?') + 'debug'); };
  await enter(base);
  await p.tap('#btn-start');
  const a = await finishAt(40.7);
  assert.ok(a.text.includes('40 metros') && a.link.endsWith('?challenge=40'), a.link);
  await enter(a.link);
  assert.match(await p.textContent('#challenge'), /Te han retado a superar los 40 metros de Juanete/);
  await p.tap('#btn-start');
  assert.equal(await p.textContent('#goal-label'), 'Reto: 40 m');
  const b = await finishAt(30);
  assert.ok(b.text.includes('a los 30 metros') && b.link.endsWith('?challenge=40'));
  assert.match(await p.textContent('#over-badge'), /faltado 10 m/);
  await enter(b.link);
  await p.tap('#btn-start');
  const c = await finishAt(55.2);
  assert.ok(c.text.includes('a los 55 metros') && c.link.endsWith('?challenge=55'));
  assert.match(await p.textContent('#over-badge'), /Reto superado/);
  await enter(c.link);
  assert.match(await p.textContent('#challenge'), /55 metros/);
});

await check('pausa al salir y vuelve donde estaba; el sonido recuerda su estado', 'Pixel 7', async (p) => {
  await p.goto(`${base}?debug`);
  await p.tap('#btn-start');
  await p.waitForTimeout(400);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await screen(p), 'pause');
  const x = await p.evaluate(() => juanete.world.physics.x);
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => juanete.world.physics.x), x);
  await p.tap('#btn-resume');
  assert.equal(await screen(p), 'play');
  assert.equal(await p.evaluate(() => juanete.audio.ctx.state), 'running');
  await p.tap('#btn-mute');
  await p.reload();
  assert.equal(await p.getAttribute('#btn-mute', 'aria-label'), 'Activar sonido');
});

await check('la música y el trombón triste suenan sin saturar y se callan; no hay voces', 'Pixel 7', async (p) => {
  await p.goto(`${base}?debug`);
  await p.tap('#btn-start');
  const r = await p.evaluate(async () => {
    const a = juanete.audio; juanete.autopilot = (w) => { w.physics.theta = 0; w.physics.omega = 0; return 0; };
    const an = a.ctx.createAnalyser(); an.fftSize = 2048; a.out.connect(an);
    const buf = new Float32Array(2048);
    const listen = async (ms) => { let peak = 0, sum = 0, n = 0; const t = performance.now(); while (performance.now() - t < ms) { an.getFloatTimeDomainData(buf); for (const v of buf) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n++; } await new Promise((k) => setTimeout(k, 25)); } return { peak, rms: Math.sqrt(sum / n) }; };
    await new Promise((k) => setTimeout(k, 700));
    a.step = () => {};
    const music = await listen(3000);
    a.setMusic(false); await listen(400);
    const silence = await listen(200);
    a.sadTrombone(); const sad = await listen(1200);
    return { music, silence, sad, voces: typeof a.speak + typeof a.voice, habla: speechSynthesis.speaking || speechSynthesis.pending };
  });
  console.log('  ' + JSON.stringify(r));
  assert.ok(r.music.rms > 0.01, 'música inaudible');
  assert.ok(r.silence.rms < 0.002, 'no se calla');
  assert.ok(r.music.peak < 0.95 && r.sad.peak > 0.05 && r.sad.peak < 0.95);
  assert.equal(r.voces, 'undefinedundefined');
  assert.equal(r.habla, false);
});

await check('con nombre: «X te reta a Juanete», ranking del grupo y ranking de amigos', 'iPhone SE', async (p) => {
  const finishAt = async (d, name) => { await p.evaluate((d) => { juanete.world.distance = d; juanete.world.physics.theta = 1.1; }, d); await over(p, name); await p.waitForTimeout(600); };
  await p.goto(`${base}?debug`);
  await p.tap('#btn-start');
  await p.evaluate(() => { juanete.world.distance = 42; juanete.world.physics.theta = 1.1; }); await ended(p);
  assert.equal(await screen(p), 'record', 'el récord pide el nombre antes del resultado');
  assert.ok(await p.isVisible('text=Nombre para el ranking'));
  await p.waitForTimeout(500); await p.screenshot({ path: 'tests/shots/caja.png' });
  await p.tap('#name');
  await p.keyboard.type('Ada Díaz');
  assert.equal(await screen(p), 'record', 'escribir a, d o espacio no juega');
  await p.keyboard.press('Enter');
  assert.equal(await screen(p), 'over');
  await p.waitForTimeout(500);
  for (const t of ['Copiar mensaje', 'te reta a Juanete', 'Demuéstralo']) assert.equal(await p.locator(`text=${t}`).filter({ visible: true }).count(), 0, t);
  const t1 = await shareText(p);
  assert.ok(t1.startsWith('Ada Díaz te reta a Juanete\n'), t1);
  await p.tap('#btn-retry'); await p.evaluate(() => { juanete.world.distance = 20; juanete.world.physics.theta = 1.1; }); await ended(p);
  assert.equal(await screen(p), 'over', 'sin récord no se pide nada');
  const link = t1.split('\n').pop();
  await p.evaluate(() => { localStorage.clear(); });
  await p.goto(`${link}&debug`);
  assert.match((await p.textContent('#challenge')).replace(/\s+/g, ' '), /¡Ada Díaz te reta a Juanete!Supera los 42 metros/);
  await p.screenshot({ path: 'tests/shots/reto-nombre.png' });
  await p.tap('#btn-start'); await finishAt(60, 'Gabino');
  await p.waitForTimeout(500); await p.screenshot({ path: 'tests/shots/fin-nombre.png' });
  const t2 = await shareText(p);
  assert.ok(t2.startsWith('Gabino te reta') && t2.includes('a los 60 metros') && t2.includes('r=Gabino.60_Ada+D%C3%ADaz.42'), t2);
  for (const id of ['#btn-share', '#btn-retry']) { const b = await p.locator(id).boundingBox(); assert.ok(b.y + b.height <= p.viewportSize().height, id); }
  await p.tap('#btn-rank');
  assert.deepEqual(await p.locator('#rank-list li span').allTextContents(), ['Gabino', 'Ada Díaz']);
  await p.screenshot({ path: 'tests/shots/ranking.png' });
  await p.tap('#btn-rank-close');
  assert.equal(await screen(p), 'over');
});

await check('ranking común entre móviles: salen todos, se recuerda la marca y se suben las partidas antiguas', 'Pixel 7', async (_p) => {
  // La función real de Vercel contra un Redis de mentira, servida bajo un dominio público simulado.
  const { run } = fakeRedis();
  Object.assign(process.env, { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', CLAVE_PANEL: 'clave-larga' });
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => (String(u).startsWith('https://redis.test') ? new Response(JSON.stringify(JSON.parse(o.body).map((c) => ({ result: run(c) })))) : real(u, o));
  let down = true; // empieza sin base de datos, como estaba en producción
  const phone = async (store = {}) => {
    const ctx = await browser.newContext({ ...devices['Pixel 7'] });
    await ctx.route('https://juanete.test/**', async (route) => {
      const q = route.request(); const u = new URL(q.url());
      if (u.pathname === '/api/juego') {
        if (down) return route.fulfill({ status: 503, json: { error: 'x' } });
        const r = await api[q.method()](new Request(q.url(), { method: q.method(), headers: { 'content-type': 'application/json' }, body: q.method() === 'POST' ? q.postData() : undefined }));
        return route.fulfill({ status: r.status, body: await r.text(), headers: { 'content-type': 'application/json' } });
      }
      const r = await real(base.slice(0, -1) + u.pathname);
      return route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') }, body: Buffer.from(await r.arrayBuffer()) });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('https://juanete.test/');
    await p.evaluate((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, store);
    await p.reload();
    return p;
  };
  const list = async (p) => { await p.waitForTimeout(500); return (await p.locator('#rank-list li').allTextContents()).map((t) => t.replace(/^\D*?\d*\.?(?=\p{L})/u, '')); };
  const names = async (p) => { await p.waitForTimeout(500); return p.locator('#rank-list li span').allTextContents(); };

  const a = await phone({ 'juanete.nombre': 'Gabino', 'juanete.record': '88' });
  await a.tap('#btn-rank');
  assert.deepEqual(await names(a), ['Gabino'], 'sin servidor enseña lo del móvil');
  assert.match(await a.textContent('#rank-note'), /no está disponible/);
  down = false;
  await a.reload(); await a.waitForTimeout(500); // la partida antigua se sube sola

  const b = await phone();
  await b.tap('#btn-rank');
  assert.deepEqual(await names(b), ['Gabino'], 'otro móvil ve a Gabino');
  for (const t of ['Todos', 'Este móvil']) assert.equal(await b.getByText(t, { exact: true }).count(), 0);
  await b.fill('#player', 'Ana'); await b.tap('#rank-me button');
  await b.tap('#btn-rank-close');
  await b.tap('#btn-start'); await b.waitForTimeout(700); await b.keyboard.down('ArrowRight');
  await ended(b);
  if ((await screen(b)) === 'record') { assert.equal(await b.inputValue('#name'), 'Ana', 'recuerda el nombre'); await b.waitForTimeout(500); await b.click('#record-box .big'); }
  await b.waitForTimeout(700);
  const m = Number(await b.textContent('#over-m'));
  await b.tap('#btn-rank');
  assert.deepEqual(await names(b), m ? ['Gabino', 'Ana'] : ['Gabino']);
  await b.screenshot({ path: 'tests/shots/ranking.png' });

  // Gabino estrena móvil: con poner su nombre recupera sus 88 metros
  const c = await phone();
  await c.tap('#btn-rank'); await c.fill('#player', 'gabino'); await c.tap('#rank-me button');
  await c.waitForTimeout(600);
  assert.equal(await c.locator('#rank-list li.me').count(), 1);
  assert.equal(await c.evaluate(() => JSON.parse(localStorage.getItem('juanete.jugadores'))[0].meters), 88);
  assert.ok((await list(c)).length === (m ? 2 : 1), 'sin duplicados');
  globalThis.fetch = real;
});

await check('la barra llega a 25 m, cambia de escenario y los metros se suman', 'iPhone SE', async (p) => {
  await p.goto(`${base}?debug&challenge=127`);
  await p.tap('#btn-start');
  assert.equal(await p.textContent('#stage-label'), 'Nivel 1 · La calle');
  const run = (x) => p.evaluate((x) => { const w = juanete.world; juanete.autopilot = () => 0; for (let i = 0; i < 1e5 && w.physics.x < x; i++) { w.physics.theta = 0; w.physics.omega = 0; for (const e of w.step(0)) juanete.handle(e); } }, x);
  const fill = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById('stage-fill')).transform).a);
  await run(24); await p.waitForTimeout(100);
  assert.ok((await fill()) > 0.88);
  const seen = [];
  for (const x of [25.5, 75.5, 125.5, 175.5, 225.5]) {
    await run(x); await p.waitForTimeout(150);
    assert.ok((await fill()) < 0.1, 'la barra vuelve a empezar');
    seen.push((await p.textContent('#stage-label')).split(' · ')[1]);
  }
  assert.deepEqual([...seen].sort(), ['El bar', 'El concierto', 'El pueblo', 'La cena', 'La clínica']);
  await run(237);
  await p.evaluate(() => { juanete.autopilot = () => 1; juanete.world.physics.theta = 1.1; });
  await over(p); await p.waitForTimeout(1100);
  const sum = await p.textContent('#over-sum');
  assert.equal(sum.match(/\d+(?! antes)/g).slice(-4).reduce((a, b) => a + Number(b), 0), 162, sum);
  const badge = await p.locator('#over-badge').boundingBox(); const act = await p.locator('#over-actions').boundingBox();
  assert.ok(badge.y + badge.height <= act.y + 2, 'los resultados se pisan');
  await p.screenshot({ path: 'tests/shots/suma.png' });
});

await check('iPhone: suena con el interruptor de silencio, tras una interrupción y si el audio se congela', 'iPhone 13', async (p) => {
  // iOS moderno: navigator.audioSession
  await p.addInitScript(() => { if (!location.search.includes('viejo')) Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }); else Object.defineProperty(navigator, 'audioSession', { value: undefined }); });
  await p.goto(`${base}?debug`);
  await p.tap('#btn-start'); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => navigator.audioSession.type), 'playback');
  assert.equal(await p.evaluate(() => juanete.audio.ctx.state), 'running');
  const t = await touch(p);
  await p.evaluate(() => { juanete.autopilot = () => { juanete.world.physics.theta = 0; juanete.world.physics.omega = 0; return 0; }; return juanete.audio.ctx.suspend(); });
  await t.down(-1); await t.up(); await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => juanete.audio.ctx.state), 'running', 'se recupera con un toque de juego');
  // Contexto congelado: dice running pero el reloj no avanza
  await p.evaluate(() => { const c = juanete.audio.ctx; window.roto = c; const at = c.currentTime; Object.defineProperty(c, 'currentTime', { get: () => at }); juanete.audio.mark = null; });
  await t.down(-1); await t.up(); await p.waitForTimeout(1200); await t.down(1); await t.up(); await p.waitForTimeout(400);
  assert.ok(await p.evaluate(() => juanete.audio.ctx !== window.roto && juanete.audio.ctx.state === 'running' && juanete.audio.music.playing), 'se crea otro contexto con música');
  await p.tap('#btn-mute');
  assert.equal(await p.evaluate(() => navigator.audioSession.type), 'auto', 'al silenciar, el móvil vuelve a lo suyo');
  // iOS antiguo: <audio> mudo en bucle
  await p.evaluate(() => localStorage.clear());
  await p.goto(`${base}?debug&viejo`);
  await p.tap('#btn-start'); await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(() => [juanete.audio.silent.paused, juanete.audio.silent.loop, juanete.audio.silent.error]), [false, true, null]);
});

await check('teclado: espacio para empezar, flechas para corregir', 'Desktop Chrome', async (p) => {
  await p.goto(`${base}?debug`);
  await p.keyboard.press('Space');
  assert.equal(await screen(p), 'play');
  await p.keyboard.down('ArrowLeft');
  await p.waitForTimeout(650);
  assert.ok((await p.evaluate(() => juanete.world.physics.theta)) < -0.05);
  await p.keyboard.up('ArrowLeft');
});

await check('rendimiento con CPU de gama baja (x4 más lenta)', 'Pixel 7', async (p) => {
  await p.goto(`${base}?debug`);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.tap('#btn-start');
  await p.evaluate(() => { const w = juanete.world; w.stages.order = ['street', 'concert', 'bar', 'clinic']; w.physics.x = 60; juanete.scenery.follow(w, 0.016, true); });
  const r = await p.evaluate(() => {
    // En el concierto, el escenario con más gente. Coste de JS por frame: simulación + órdenes de dibujo (la rasterización depende de la GPU del móvil).
    const f = juanete; let t = 0; const ts = [];
    f.autopilot = (w) => { const e = w.physics.theta + w.physics.omega * 0.45; return Math.abs(e) < 0.05 ? 0 : e > 0 ? -1 : 1; };
    for (let i = 0; i < 300; i++) { const a = performance.now(); f.world.step(f.autopilot(f.world)); f.world.step(f.autopilot(f.world)); f.render(1 / 60); ts.push(performance.now() - a); t++; }
    ts.sort((a, b) => a - b); return { p50: ts[150], p95: ts[285] };
  });
  console.log(`  JS por frame: p50 ${r.p50.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms`);
  assert.ok(r.p50 < 12, 'demasiado lento');
});

await browser.close();
await srv.close();
if (errors.length) { console.log('Errores de consola:\n' + errors.join('\n')); failed++; }
console.log(failed ? `\n${failed} con problemas` : '\nTodo bien');
process.exit(failed ? 1 : 0);
