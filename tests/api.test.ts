import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cleanName } from '../src/ChallengeManager.ts';
// @ts-expect-error la función de Vercel es JavaScript sin tipos
import * as api from '../api/juego.js';

/** Redis de mentira con las órdenes que usa la función. */
let db: Map<string, any>;
const run = (c: string[]): unknown => {
  const [op, k, ...a] = c;
  const h = () => { if (!db.has(k)) db.set(k, new Map()); return db.get(k) as Map<string, any>; };
  switch (op) {
    case 'INCR': db.set(k, (db.get(k) ?? 0) + 1); return db.get(k);
    case 'EXPIRE': return 1;
    case 'SET': db.set(k, a[0]); return 'OK';
    case 'GETDEL': { const v = db.get(k) ?? null; db.delete(k); return v; }
    case 'HINCRBY': h().set(a[0], Number(h().get(a[0]) ?? 0) + Number(a[1])); return h().get(a[0]);
    case 'HGETALL': return [...(db.get(k) ?? new Map())].flat().map(String);
    case 'ZADD': assert.equal(a[0], 'GT'); h().set(a[2], Math.max(h().get(a[2]) ?? 0, Number(a[1]))); return 1;
    case 'ZREM': return h().delete(a[0]) ? 1 : 0;
    case 'ZREVRANK': return [...h()].sort((x, y) => y[1] - x[1]).findIndex(([n]) => n === a[0]);
    case 'ZRANGE': return [...h()].sort((x, y) => y[1] - x[1]).slice(Number(a[0]), Number(a[1]) + 1).flatMap(([n, v]) => [n, String(v)]);
  }
  throw new Error(`orden sin simular: ${op}`);
};
beforeEach(() => {
  db = new Map();
  Object.assign(process.env, { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', CLAVE_PANEL: 'gabino-2026' });
  globalThis.fetch = (async (_u: string, o: RequestInit) => new Response(JSON.stringify(JSON.parse(String(o.body)).map((c: string[]) => ({ result: run(c) }))))) as typeof fetch;
});
const post = async (b: object, ip = '1.1.1.1') => { const r = await api.POST(new Request('https://j.app/api/juego', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, origin: 'https://emartinezagra.github.io' }, body: JSON.stringify(b) })); return { status: r.status, body: await r.json(), headers: r.headers }; };
const get = (q = '') => api.GET(new Request(`https://j.app/api/juego${q}`));
const age = (id: string, secs: number) => db.set(`juanete:partida:${id}`, Date.now() - secs * 1000);

test('cuenta visitas, visitantes, retos, partidas y compartidos, y el panel los enseña solo con la clave', async () => {
  await post({ a: 'visita', nuevo: true, reto: true }); await post({ a: 'visita', nuevo: false }); await post({ a: 'empezar' }); await post({ a: 'compartir' });
  const t = db.get('juanete:totales');
  assert.deepEqual(Object.fromEntries(t), { visitas: 2, visitantes: 1, retos: 1, partidas: 1, compartidos: 1 });
  assert.equal((await get('?panel=mala')).status, 403);
  const html = await (await get('?panel=gabino-2026')).text();
  assert.ok(html.includes('Visitas') && html.includes('<td>2</td>'));
  process.env.CLAVE_PANEL = '';
  assert.equal((await get('?panel=')).status, 403, 'sin clave configurada nadie entra');
});

test('ranking: guarda la mejor marca, da el puesto y no deja repetir ni inventar partidas', async () => {
  const play = async (name: string, meters: number, secs = 200) => { const { id } = (await post({ a: 'empezar' })).body; age(id, secs); return { id, r: await post({ a: 'puntos', id, name, meters }) }; };
  assert.equal((await play('Gabino', 127)).r.body.rank, 1);
  const ana = await play('Ana', 150);
  assert.equal(ana.r.body.rank, 1);
  assert.equal((await post({ a: 'puntos', id: ana.id, name: 'Ana', meters: 160 })).status, 422, 'partida ya usada');
  await play('Gabino', 30);
  assert.deepEqual((await (await get()).json()).top, [{ name: 'Ana', meters: 150 }, { name: 'Gabino', meters: 127 }]);
  assert.equal((await play('Tramposo', 5000, 20)).r.status, 422);
  for (const b of [{ name: '', meters: 5 }, { name: 'X', meters: 1.5 }, { name: 'X', meters: '9' }, { name: '<>', meters: 9 }]) assert.equal((await post({ a: 'puntos', id: ana.id, ...b })).status, 400);
});

test('límites, CORS, errores claros sin base de datos y borrado desde el panel', async () => {
  let last = 0;
  for (let i = 0; i < 45; i++) last = (await post({ a: 'visita' }, '9.9.9.9')).status;
  assert.equal(last, 429);
  const ok = await post({ a: 'visita' });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://emartinezagra.github.io');
  assert.ok(![...db.keys()].some((k) => k.includes('9.9.9.9')), 'no se guarda la IP');
  run(['ZADD', 'juanete:ranking', 'GT', '9', 'Feo']);
  const f = new URLSearchParams({ panel: 'gabino-2026', borrar: 'Feo' });
  await api.POST(new Request('https://j.app/api/juego', { method: 'POST', body: f }));
  assert.equal(db.get('juanete:ranking').size, 0);
  delete process.env.KV_REST_API_URL;
  const r = await get();
  assert.equal(r.status, 503);
  assert.match((await r.json()).error, /Redis/);
});

test('el servidor limpia los nombres igual que el juego', () => {
  for (const n of ['  Ana  ', '<img src=x>', 'María José de la O', 'a_b.c', '😀Pepe', 'ñandú-7']) assert.equal(api.cleanName(n), cleanName(n));
});
