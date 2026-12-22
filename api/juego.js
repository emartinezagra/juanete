// Función de Vercel: contador de visitas, ranking mundial y panel privado. Datos en Redis (Upstash) por HTTP.
// Variables: KV_REST_API_URL y KV_REST_API_TOKEN (las pone Vercel al conectar Redis) y CLAVE_PANEL (la eliges tú).
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

const env = (...names) => names.map((n) => process.env[n]).find(Boolean) ?? '';
const ORIGINS = ['https://emartinezagra.github.io'];
const RANKING = 'juanete:ranking';
const NAMES = 'juanete:nombres';
const TOTALS = 'juanete:totales';

async function redis(...commands) {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
  const token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) throw new Error('sin-base-de-datos');
  const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(commands.map((c) => c.map(String))) });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}

export function cleanName(raw) {
  return String(raw ?? '').normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
}
const day = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });

function headers(req, type = 'application/json; charset=utf-8') {
  const h = { 'Content-Type': type, 'Cache-Control': 'no-store', Vary: 'Origin' };
  const o = req.headers.get('origin');
  if (ORIGINS.includes(o)) { h['Access-Control-Allow-Origin'] = o; h['Access-Control-Allow-Headers'] = 'Content-Type'; h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'; }
  return h;
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: headers(req) });

/** Límite por visitante. La IP no se guarda: solo una huella irreversible que caduca en un minuto. */
async function tooMany(req, max = 40) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  const k = `juanete:limite:${createHash('sha256').update(ip + env('CLAVE_PANEL', 'KV_REST_API_TOKEN')).digest('hex').slice(0, 24)}`;
  const [n] = await redis(['INCR', k], ['EXPIRE', k, 60, 'NX']);
  return n > max;
}

async function count(what) {
  const d = `juanete:dia:${day()}`;
  await redis(...what.flatMap((w) => [['HINCRBY', TOTALS, w, 1], ['HINCRBY', d, w, 1]]), ['EXPIRE', d, 60 * 60 * 24 * 90]);
}

async function top(n = 100) {
  const [flat, names] = await redis(['ZRANGE', RANKING, 0, n - 1, 'REV', 'WITHSCORES'], ['HGETALL', NAMES]);
  const shown = new Map();
  for (let i = 0; i < (names?.length ?? 0); i += 2) shown.set(names[i], names[i + 1]);
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push({ name: shown.get(flat[i]) ?? flat[i], meters: Number(flat[i + 1]) });
  return out;
}

/** «gabino» y «Gabino» son la misma persona, juegue desde donde juegue. */
const keyOf = (name) => name.toLocaleLowerCase('es');
async function save(name, meters) {
  const k = keyOf(name);
  const [, , rank, best] = await redis(['ZADD', RANKING, 'GT', meters, k], ['HSET', NAMES, k, name], ['ZREVRANK', RANKING, k], ['ZSCORE', RANKING, k]);
  return { rank: rank + 1, meters: Number(best) };
}

export async function OPTIONS(req) { return new Response(null, { status: 204, headers: headers(req) }); }

export async function POST(req) {
  try {
    if ((req.headers.get('content-type') ?? '').includes('form')) return await panelAction(req);
    const text = await req.text();
    if (text.length > 500) return json(req, { error: 'demasiado largo' }, 413);
    let b;
    try { b = JSON.parse(text); } catch { return json(req, { error: 'formato' }, 400); }
    if (await tooMany(req)) return json(req, { error: 'despacio' }, 429);
    switch (b?.a) {
      case 'visita': await count(['visitas', ...(b.nuevo === true ? ['visitantes'] : []), ...(b.reto === true ? ['retos'] : [])]); return json(req, { ok: true });
      case 'compartir': await count(['compartidos']); return json(req, { ok: true });
      case 'empezar': {
        const id = randomUUID();
        await redis(['SET', `juanete:partida:${id}`, Date.now(), 'EX', 7200]);
        await count(['partidas']);
        return json(req, { id });
      }
      case 'puntos': {
        const name = cleanName(b.name);
        const m = b.meters;
        if (!name || !Number.isInteger(m) || m < 1 || m > 99999 || !/^[0-9a-f-]{36}$/.test(String(b.id))) return json(req, { error: 'datos' }, 400);
        // Cada partida vale para una sola marca, y nadie anda más deprisa que Juanete.
        const [started] = await redis(['GETDEL', `juanete:partida:${b.id}`]);
        const secs = (Date.now() - Number(started)) / 1000;
        if (!started || m > secs * 3.5 + 5) return json(req, { error: 'marca no válida' }, 422);
        return json(req, await save(name, m));
      }
      case 'recuperar': {
        // Récords hechos sin conexión o antes de existir el ranking. No hay partida que los avale: por eso el tope.
        const name = cleanName(b.name);
        if (!name || !Number.isInteger(b.meters) || b.meters < 1 || b.meters > 300) return json(req, { error: 'datos' }, 400);
        return json(req, await save(name, b.meters));
      }
      default: return json(req, { error: 'acción' }, 400);
    }
  } catch (e) { return fail(req, e); }
}

export async function GET(req) {
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    if (q.has('panel')) return allowed(q.get('panel')) ? await panel(req, q.get('panel')) : new Response('Clave incorrecta', { status: 403, headers: headers(req, 'text/plain; charset=utf-8') });
    if (q.has('jugador')) {
      const k = keyOf(cleanName(q.get('jugador')));
      const [m, r] = await redis(['ZSCORE', RANKING, k], ['ZREVRANK', RANKING, k]);
      return json(req, { meters: Number(m ?? 0), rank: r === null ? null : r + 1 });
    }
    return json(req, { top: await top() });
  } catch (e) { return fail(req, e); }
}

function fail(req, e) {
  const missing = e.message === 'sin-base-de-datos';
  if (!missing) console.error(e);
  return json(req, { error: missing ? 'Falta conectar Redis en Vercel (Storage)' : 'error interno' }, 503);
}

function allowed(key) {
  const real = env('CLAVE_PANEL');
  const h = (s) => createHash('sha256').update(String(s)).digest();
  return real.length >= 8 && timingSafeEqual(h(key), h(real));
}

async function panelAction(req) {
  const f = await req.formData();
  if (!allowed(f.get('panel'))) return new Response('Clave incorrecta', { status: 403 });
  const k = keyOf(String(f.get('borrar') ?? ''));
  if (k) await redis(['ZREM', RANKING, k], ['HDEL', NAMES, k]);
  return panel(req, f.get('panel'));
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function panel(req, key) {
  const days = [...Array(14)].map((_, i) => new Date(Date.now() - i * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }));
  const res = await redis(['HGETALL', TOTALS], ...days.map((d) => ['HGETALL', `juanete:dia:${d}`]));
  const obj = (a) => { const o = {}; for (let i = 0; i < (a?.length ?? 0); i += 2) o[a[i]] = a[i + 1]; return o; };
  const cols = [['visitas', 'Visitas'], ['visitantes', 'Personas nuevas'], ['retos', 'Llegan por un reto'], ['partidas', 'Partidas'], ['compartidos', 'Compartidos']];
  const row = (n, o) => `<tr><th>${n}</th>${cols.map(([k]) => `<td>${esc(o[k] ?? 0)}</td>`).join('')}</tr>`;
  const best = await top(100);
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Panel de Juanete</title>
<style>body{font:16px system-ui;margin:20px auto;max-width:760px;padding:0 12px;color:#241a33;background:#fff8e7}table{border-collapse:collapse;width:100%;margin:12px 0 28px}td,th{border-bottom:1px solid #d9cfc0;padding:7px 5px;text-align:right;font-variant-numeric:tabular-nums}th:first-child{text-align:left}thead th{font-size:13px}.t{font-weight:700;background:#ffe14d}button{font:inherit}</style>
<h1>Panel de Juanete</h1><table><thead><tr><th></th>${cols.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${row('Total', obj(res[0])).replace('<tr>', '<tr class="t">')}${days.map((d, i) => row(d, obj(res[i + 1]))).join('')}</tbody></table>
<h2>Ranking</h2><table>${best.map((b, i) => `<tr><th>${i + 1}. ${esc(b.name)}</th><td>${b.meters} m</td><td><form method="post"><input type="hidden" name="panel" value="${esc(key)}"><button name="borrar" value="${esc(b.name)}">Borrar</button></form></td></tr>`).join('') || '<tr><td>Todavía no hay marcas</td></tr>'}</table></html>`;
  return new Response(html, { headers: { ...headers(req, 'text/html; charset=utf-8'), 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } });
}
