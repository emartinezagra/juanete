import { STEP, World } from '../src/World.ts';
import { Rng, type Dir } from '../src/utils.ts';

export type Bot = (w: World, t: number) => Dir;

/** Jugador humano simulado: ve la pantalla con retraso, estima mal y tarda en soltar. */
export function human(o: { delay: number; anticip: number; dead: number; noise: number; minHold: number }, seed = 1): Bot {
  const rng = new Rng(seed * 7919 + 13);
  const hist: [number, number][] = [];
  const lag = Math.round(o.delay / STEP);
  let cur: Dir = 0;
  let until = 0;
  let err = 0;
  let nextErr = 0;
  return (w, t) => {
    hist.push([w.physics.theta, w.physics.omega]);
    if (hist.length > lag + 1) hist.shift();
    const [th, om] = hist[0];
    if (t > nextErr) { err = rng.range(-1, 1) * o.noise; nextErr = t + rng.range(0.2, 0.5); }
    if (t < until) return cur;
    const est = th + om * o.anticip + err;
    let want: Dir = cur;
    if (Math.abs(est) > o.dead) want = est > 0 ? -1 : 1;
    else if (cur !== 0 && est * -cur < o.dead * 0.3) want = 0;
    if (want !== cur) { cur = want; until = t + o.minHold * rng.range(0.7, 1.4); }
    return cur;
  };
}

export const BOTS: Record<string, (seed: number) => Bot> = {
  'sin tocar nada': () => () => 0,
  'siempre derecha': () => () => 1,
  'alterna 8/s': () => (_w, t) => (Math.floor(t * 8) % 2 ? 1 : -1),
  'alterna 4/s': () => (_w, t) => (Math.floor(t * 4) % 2 ? 1 : -1),
  'alterna 2/s': () => (_w, t) => (Math.floor(t * 2) % 2 ? 1 : -1),
  'solo toques cortos': () => (w, t) => (t % 0.2 < 0.06 ? (w.physics.theta > 0 ? -1 : 1) : 0),
  'primera vez': (s) => human({ delay: 0.34, anticip: 0.1, dead: 0.2, noise: 0.16, minHold: 0.22 }, s),
  'le pilla el truco': (s) => human({ delay: 0.27, anticip: 0.3, dead: 0.13, noise: 0.11, minHold: 0.14 }, s),
  'viciado': (s) => human({ delay: 0.22, anticip: 0.42, dead: 0.09, noise: 0.07, minHold: 0.1 }, s),
  'maestro': (s) => human({ delay: 0.18, anticip: 0.5, dead: 0.06, noise: 0.03, minHold: 0.08 }, s),
};

export function play(bot: Bot, seed: number, maxT = 900) {
  const w = new World(seed);
  let t = 0;
  const counts: Record<string, number> = {};
  let lastEvent = '';
  while (!w.physics.fallen && t < maxT) {
    for (const e of w.step(bot(w, t))) {
      counts[e.type] = (counts[e.type] ?? 0) + 1;
      if (e.type === 'trip') lastEvent = e.obstacle.kind;
      if (e.type === 'hit') lastEvent = e.hazard.kind;
    }
    t += STEP;
  }
  return { distance: w.distance, time: t, world: w, counts, lastEvent };
}

export function sample(name: string, n = 200) {
  const d: number[] = [];
  const ts: number[] = [];
  for (let s = 1; s <= n; s++) { const r = play(BOTS[name](s), s); d.push(r.distance); ts.push(r.time); }
  d.sort((a, b) => a - b); ts.sort((a, b) => a - b);
  const q = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  return { p10: q(d, 0.1), p50: q(d, 0.5), p90: q(d, 0.9), max: d[d.length - 1], t50: q(ts, 0.5) };
}
