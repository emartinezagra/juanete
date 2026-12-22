import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { fakeRedis } from './fake-redis.ts';
import { cleanName } from '../src/ChallengeManager.ts';
// @ts-expect-error la función de Vercel es JavaScript sin tipos
import * as api from '../api/juego.js';

let db: Map<string, any>;
let run: (c: string[]) => unknown;
beforeEach(() => {
  ({ db, run } = fakeRedis());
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
  run(['ZADD', 'juanete:ranking', 'GT', '9', 'feo']);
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

test('mismo nombre desde dos móviles: una sola fila, con la mejor marca, y se puede recuperar', async () => {
  await post({ a: 'recuperar', name: 'Gabino', meters: 90 });
  await post({ a: 'recuperar', name: 'gabino', meters: 60 });
  await post({ a: 'recuperar', name: 'Ana', meters: 75 });
  assert.deepEqual((await (await get()).json()).top.map((e: any) => e.meters), [90, 75]);
  assert.deepEqual(await (await get('?jugador=GABINO')).json(), { meters: 90, rank: 1 });
  assert.deepEqual(await (await get('?jugador=Nadie')).json(), { meters: 0, rank: null });
  assert.equal((await post({ a: 'recuperar', name: 'Listo', meters: 9999 })).status, 400);
});
