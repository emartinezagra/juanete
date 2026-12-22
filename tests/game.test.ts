import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CarriedItem, ITEMS, type ItemKind } from '../src/CarriedItems.ts';
import { ChallengeManager, cleanName, mergeRanking } from '../src/ChallengeManager.ts';
import { DifficultyManager } from '../src/DifficultyManager.ts';
import { HazardManager, type HazardKind } from '../src/HazardManager.ts';
import { CHORDS, freq, SONG } from '../src/MusicPlayer.ts';
import { OBSTACLES, type ObstacleKind } from '../src/ObstacleManager.ts';
import { PHYS, PhysicsController } from '../src/PhysicsController.ts';
import { nearDoor, stageLength, StageManager, stageStart } from '../src/StageManager.ts';
import { ScoreManager } from '../src/ScoreManager.ts';
import { STEP, World } from '../src/World.ts';
import { Rng, type Dir } from '../src/utils.ts';
import { BOTS, play, sample } from './bots.ts';

const diff = new DifficultyManager();
/** Cuerpo suelto en un punto del recorrido, sin terreno ni obstáculos. */
function body(theta: number, at = 100) {
  const p = new PhysicsController();
  p.theta = theta; p.omega = 0;
  const run = (secs: number, dir: (t: number) => Dir, extra: { slope?: number; curve?: number; item?: ItemKind } = {}) => {
    const it = extra.item ? new CarriedItem(extra.item) : null;
    if (it) it.age = 5;
    for (let t = 0; t < secs && !p.fallen; t += STEP) {
      const load = it ? it.update(STEP, p.theta, p.omega, p.alpha, p.accel) : null;
      p.step(STEP, dir(t), { slope: extra.slope ?? 0, curve: extra.curve ?? 0, diff: { ...diff.at(at), stepKick: 0 }, load });
    }
    return p;
  };
  return { p, run };
}

test('izquierda y derecha empujan hacia su lado', () => {
  const l = body(0).run(0.5, () => -1).theta;
  const n = body(0).run(0.5, () => 0).theta;
  const r = body(0).run(0.5, () => 1).theta;
  assert.ok(l < n - 0.1 && r > n + 0.1, `${l} ${n} ${r}`);
});

test('una pulsación larga da más fuerza media que varios toques con el mismo tiempo total', () => {
  // 0,4 s pulsados: seguidos, o en 5 toques de 0,08 s
  const work = (dir: (t: number) => Dir) => { const { p, run } = body(0); let sum = 0; for (let t = 0; t < 1.2; t += STEP) { run(STEP / 2, () => dir(t)); sum += p.muscle * STEP; } return sum; };
  const long = work((t) => (t < 0.4 ? 1 : 0));
  const taps = work((t) => (t % 0.2 < 0.08 && t < 1 ? 1 : 0));
  assert.ok(long > taps * 1.4, `${long} vs ${taps}`);
});

test('mantener pulsado recupera una inclinación importante; un toque corto no', () => {
  const lean = 0.55;
  const { p, run } = body(lean);
  let min = lean;
  for (let t = 0; t < 1.2 && !p.fallen; t += STEP) { run(STEP / 2, () => -1); min = Math.min(min, p.theta); }
  assert.ok(min < 0.1, `no se recupera: ${min}`);
  assert.equal(body(lean).run(3, (t) => (t < 0.1 ? -1 : 0)).fallen, true);
});

test('la fuerza del jugador tiene límite: aguantar más no la aumenta y acaba cansando', () => {
  const { p, run } = body(0);
  let max = 0;
  for (let t = 0; t < 1; t += STEP) { run(STEP / 2, () => 1); max = Math.max(max, p.muscle); }
  assert.ok(max <= 1);
  p.theta = 0; p.omega = 0; p.holdTime = 2;
  for (let i = 0; i < 60; i++) { p.theta = 0; run(STEP / 2, () => 1); }
  assert.ok(p.muscle < 0.8);
});

test('cuanto más inclinado, más cuesta: pasado el límite no hay vuelta atrás', () => {
  const time = (th: number) => { const { p, run } = body(th); let t = 0; while (p.theta > 0.1 && !p.fallen && t < 5) { run(STEP / 2, () => -1); t += STEP; } return p.fallen ? Infinity : t; };
  assert.ok(time(0.6) > time(0.3));
  assert.equal(body(PHYS.fallAngle + 0.01).run(0.1, () => -1).fallen, true);
  const b = body(0.85); b.p.omega = 0.8;
  assert.equal(b.run(3, () => -1).fallen, true);
});

test('cuestas y curvas empujan hacia donde dicen las señales', () => {
  const base = body(0).run(0.8, () => 0).theta;
  assert.ok(body(0).run(0.8, () => 0, { slope: 0.2 }).theta < base, 'subir echa hacia atrás');
  assert.ok(body(0).run(0.8, () => 0, { slope: -0.2 }).theta > base, 'bajar echa hacia delante');
  assert.ok(body(0).run(0.8, () => 0, { curve: 0.6 }).theta > base);
  assert.ok(body(0).run(0.8, () => 0, { curve: -0.6 }).theta < base);
});

test('todos los objetos alteran el equilibrio y el centro de gravedad', () => {
  const free = body(0.2).run(0.8, () => 0);
  for (const k of Object.keys(ITEMS) as ItemKind[]) {
    const { p, run } = body(0.2);
    run(0.8, () => 0, { item: k });
    assert.ok(Math.abs(p.theta - free.theta) > 0.004, `${k}: ${p.theta} vs ${free.theta}`);
    assert.ok(Math.abs(p.com.x - Math.sin(p.theta)) + Math.abs(p.com.h - Math.cos(p.theta)) > 0.003, k);
  }
  const bottle = body(0.2).run(0.8, () => 0, { item: 'bottle' });
  assert.ok(bottle.com.h > free.com.h, 'la botella sube el centro de gravedad');
});

test('las bolsas se balancean de verdad con el cuerpo', () => {
  const it = new CarriedItem('oranges');
  let max = 0;
  for (let t = 0; t < 4; t += STEP) { it.update(STEP, 0.3 * Math.sin(t * 3), 0, -2.7 * Math.sin(t * 3), 0); max = Math.max(max, Math.abs(it.pendulums[0].angle)); }
  assert.ok(max > 0.15 && max < 1.4, String(max));
});

test('cada obstáculo empuja y frena como indica su dibujo, una sola vez', () => {
  for (const kind of Object.keys(OBSTACLES) as ObstacleKind[]) {
    const w = new World(3);
    w.obstacles.add(kind, 1.2);
    const o = w.obstacles.list.find((q) => q.x === 1.2)!;
    let hits = 0;
    while (w.physics.x < 2.2 && !w.physics.fallen) {
      const before = w.physics.omega;
      const v = w.physics.v;
      for (const e of w.step(0)) if (e.type === 'trip') {
        hits++;
        assert.equal(Math.sign(w.physics.omega - before), o.dir, kind);
        assert.ok(kind === 'banana' ? w.physics.v > v * 1.05 : w.physics.v < v * 0.95, kind);
      }
    }
    assert.equal(hits, 1, kind);
  }
});

test('los sustos avisan antes, empujan hacia su lado y las macetas se pueden esquivar', () => {
  const setup = (kind: HazardKind) => {
    const p = new PhysicsController();
    const m = new HazardManager(new Rng(5), diff);
    p.x = 1; p.v = 1.4; p.theta = 0;
    return { p, m, h: m.start(kind, p) };
  };
  for (const kind of ['ball', 'pigeon', 'gust'] as const) {
    const { p, m, h } = setup(kind);
    let hitAt = 0; let push = 0; let kick = 0;
    for (let t = 0; t < 6 && m.current; t += STEP) {
      const before = p.omega;
      const r = m.update(STEP, p);
      if (r.events.some((e) => e.type === 'hit')) hitAt = t;
      kick += p.omega - before; push += r.torque;
      if (t < h.warn - 0.05) assert.equal(kick + push, 0, 'nada antes del aviso');
    }
    assert.ok(hitAt >= 0.75, `${kind} avisa ${hitAt}`);
    assert.equal(Math.sign(kick * 100 + push), h.dir, kind);
    assert.equal(m.current, null, 'termina');
  }
  const drop = (speed: number) => {
    const { p, m } = setup('drop');
    const out: string[] = [];
    for (let t = 0; t < 2; t += STEP) { p.x += speed * STEP; out.push(...m.update(STEP, p).events.map((e) => e.type)); }
    return out;
  };
  assert.deepEqual(drop(1.4), ['hit']);
  assert.deepEqual(drop(0.95), ['miss'], 'frenando se esquiva');
  assert.deepEqual(drop(1.85), ['miss'], 'acelerando también');
});

test('la dificultad sube de forma continua y el principio es llano', () => {
  let prev = diff.at(0);
  for (let x = 5; x <= 600; x += 5) {
    const d = diff.at(x);
    assert.ok((x <= 35 || d.reflex <= prev.reflex + 1e-9) && d.damping <= prev.damping + 1e-9 && d.maxSlope >= prev.maxSlope - 1e-9 && d.speed >= prev.speed - 1e-9 && d.obstacleGap <= prev.obstacleGap + 1e-9, `x=${x}`);
    prev = d;
  }
  assert.ok(diff.at(1e6).obstacleGap > 3 && diff.at(1e6).ramp > 0.4, 'nunca imposible');
  const w = new World(9);
  for (let x = 0; x < DifficultyManager.FLAT_UNTIL; x += 0.5) assert.equal(w.terrain.slope(x), 0);
  let max = 0;
  for (let x = 20; x < 200; x += 0.5) max = Math.max(max, Math.abs(w.terrain.slope(x)));
  assert.ok(max > 0.05);
});

test('misma semilla y mismas pulsaciones, misma partida', () => {
  assert.equal(play(BOTS['viciado'](4), 4).distance, play(BOTS['viciado'](4), 4).distance);
});

test('equilibrio: ni regalado ni imposible, y premia la habilidad', () => {
  const idle = sample('sin tocar nada', 40);
  const novice = sample('primera vez', 150);
  const mid = sample('le pilla el truco', 150);
  const good = sample('viciado', 150);
  const master = sample('maestro', 150);
  assert.ok(idle.p50 > 3 && idle.p50 < 10, `sin tocar: ${idle.p50}`);
  assert.ok(novice.p50 > 9 && novice.p50 < 35, `novato: ${novice.p50}`);
  assert.ok(novice.p50 * 1.6 < mid.p50 && mid.p50 * 1.2 < good.p50 && good.p50 < master.p50);
  assert.ok(master.max < 600 && good.p50 < 200);
});

test('aporrear botones en automático no sirve', () => {
  for (const b of ['alterna 8/s', 'alterna 4/s', 'alterna 2/s', 'siempre derecha']) assert.ok(sample(b, 30).p90 < 12, b);
});

test('la distancia son metros completos y se congela al caer', () => {
  assert.equal(ScoreManager.meters(127.99), 127);
  assert.equal(ScoreManager.meters(-1), 0);
  const w = new World(1);
  while (!w.physics.fallen) w.step(1);
  const d = w.distance;
  for (let i = 0; i < 400; i++) w.step(0);
  assert.equal(w.distance, d);
  assert.ok(w.physics.settled);
});

test('el récord persiste, solo sube y tolera almacenamiento roto', () => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  const s = new ScoreManager(store);
  assert.equal(s.submit(50).isRecord, true);
  assert.equal(s.submit(30).isRecord, false);
  assert.equal(new ScoreManager(store).best, 50);
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const b = new ScoreManager(broken);
  assert.equal(b.submit(12).isRecord, true);
  assert.equal(b.best, 12);
  assert.equal(new ScoreManager({ getItem: () => 'NaN<script>', setItem() {} }).best, 0);
});

test('lee el reto de la URL y descarta basura', () => {
  const t = (q: string) => new ChallengeManager(`https://x.es/j/${q}`).target;
  assert.equal(t('?challenge=127'), 127);
  assert.equal(t('?fbclid=abc&challenge=9'), 9);
  assert.equal(t('?challenge=12.7'), 12);
  for (const q of ['', '?challenge=', '?challenge=0', '?challenge=-5', '?challenge=abc', '?challenge=1e9', '?challenge=9999999', '?challenge=<b>1</b>']) assert.equal(t(q), null, q);
});

test('mensajes de WhatsApp: primera marca, victoria, derrota y empate', () => {
  const free = new ChallengeManager('https://x.es/j/?fbclid=1');
  const m = free.message({ meters: 127, itemShare: ITEMS.bottle.share });
  for (const s of ['JUANETE', '127 metros', 'lleva una botella en la cabeza y aun así', '¿Te atreves', 'https://x.es/j/?challenge=127']) assert.ok(m.includes(s), s);
  assert.ok(!m.includes('fbclid'));
  assert.ok(free.message({ meters: 1 }).includes('1 metro.'));
  assert.ok(free.message({ meters: 0 }).endsWith('https://x.es/j/'));

  const ch = new ChallengeManager('https://x.es/j/?challenge=127');
  const win = ch.message({ meters: 154 });
  assert.ok(win.includes('camine 154 metros') && win.includes('Tus 127 metros son cosa del pasado') && win.includes('?challenge=154'));
  const lose = ch.message({ meters: 100 });
  assert.ok(lose.includes('Me has ganado por 27 metros') && lose.includes('no se va a quedar así') && lose.includes('?challenge=127'));
  assert.ok(ch.message({ meters: 127 }).includes('EMPATE'));

  const u = new URL(ch.whatsappLink({ meters: 154 }));
  assert.equal(u.origin + u.pathname, 'https://wa.me/');
  assert.equal(u.searchParams.get('text'), win);
});

test('el enlace va solo en su línea y con dominio público para que WhatsApp lo haga pulsable', () => {
  const line = (c: ChallengeManager) => c.message({ meters: 33 }).split('\n').pop();
  assert.equal(line(new ChallengeManager('https://juanete.es/')), 'https://juanete.es/?challenge=33');
  assert.equal(new ChallengeManager('https://juanete.es/').privateLink, false);
  for (const h of ['http://localhost:4173/', 'http://192.168.1.20:4173/', 'file:///home/x/juanete-prueba.html', 'http://mipc.local/', 'http://10.0.0.4/']) {
    assert.equal(new ChallengeManager(h).privateLink, true, h);
    const c = new ChallengeManager(h, 'https://juanete.es/');
    assert.equal(c.privateLink, false);
    assert.equal(line(c), 'https://juanete.es/?challenge=33', h);
  }
});

test('la partitura cuadra: 8 corcheas por compás, notas válidas y tiempos fuertes dentro del acorde', () => {
  let strong = 0; let inside = 0;
  for (const [i, b] of SONG.entries()) {
    const tones = new Set(CHORDS[b.chord].map((n) => n.slice(0, -1)));
    for (const [, line] of b.parts) {
      const steps = line.split(' ');
      assert.equal(steps.length, 8, `compás ${i}: ${line}`);
      steps.forEach((q, s) => {
        if (q === '.' || q === '-') return;
        for (const n of q.split('/')) assert.ok(freq(n.replace('~', '')) > 100 && freq(n.replace('~', '')) < 1500, n);
        if (s % 4 === 0) { strong++; if (tones.has(q.split('/')[0].replace('~', '').slice(0, -1))) inside++; }
      });
    }
  }
  assert.ok(inside / strong > 0.8, `${inside}/${strong}`);
});

test('empieza en la calle, cambia a los 25 m y luego cada 50 sin repetir seguido y los metros suman el total', () => {
  for (let seed = 1; seed < 60; seed++) {
    const st = new StageManager(new Rng(seed));
    assert.equal(st.sceneAt(0), 'street');
    assert.equal(st.sceneAt(24.99), 'street');
    assert.notEqual(st.sceneAt(25), 'street');
    assert.equal(st.sceneAt(25), st.sceneAt(74.9));
    assert.notEqual(st.sceneAt(74.9), st.sceneAt(75));
    assert.deepEqual([1, 2, 3, 4, 5].map((i) => st.at(i)).sort(), ['bar', 'clinic', 'concert', 'village', 'xmas']);
    for (let i = 1; i < 20; i++) { assert.notEqual(st.at(i), st.at(i - 1)); assert.notEqual(st.at(i), 'street'); }
    for (const m of [0, 1, 24, 25, 26, 75, 76, 137, 623]) assert.equal(st.breakdown(m).reduce((a, b) => a + b.meters, 0), m);
    assert.deepEqual(st.breakdown(137).map((q) => q.meters), [25, 50, 50, 12]);
  }
});

test('cada escenario es más rápido y más inestable que el anterior', () => {
  for (let i = 1; i < 12; i++) {
    const a = diff.at(stageStart(i) + 12);
    const b = diff.at(stageStart(i + 1) + 12);
    assert.ok(b.speed > a.speed && b.reflex < a.reflex && b.damping < a.damping && b.hazardForce > a.hazardForce, `escenario ${i}`);
  }
  assert.ok(stageLength(0) === 25 && diff.at(90).speed > diff.at(20).speed * 1.12, 'el salto se nota');
});

test('en las puertas hay respiro: suelo llano y sin obstáculos', () => {
  for (let seed = 1; seed < 40; seed++) {
    const w = new World(seed);
    for (let x = 0; x < 320; x += 5) w.obstacles.update(x);
    for (const d of [25, 75, 125, 175, 225, 275]) for (let x = d - 1; x <= d + 2.5; x += 0.5) assert.ok(Math.abs(w.terrain.slope(x)) < 1e-9 && Math.abs(w.terrain.curve(x)) < 1e-9, `semilla ${seed}, x=${x}`);
    for (const o of w.obstacles.list) { assert.equal(nearDoor(o.x), 0); assert.equal(o.scene, w.stages.sceneAt(o.x)); }
  }
});

test('nombres: se limpian, viajan en el enlace y firman el reto', () => {
  assert.equal(cleanName('  <b>Gabino</b>_.  '), 'bGabinob');
  assert.equal(cleanName('María José de la O'), 'María José de');
  assert.equal(cleanName(null), '');
  const a = new ChallengeManager('https://x.es/j/');
  const msg = a.message({ meters: 127, name: 'Gabino' });
  assert.ok(msg.startsWith('🥊 *Gabino te reta a JUANETE*'), msg);
  const link = msg.split('\n').pop()!;
  assert.match(link, /^https:\/\/x\.es\/j\/\?challenge=127&de=Gabino&r=Gabino\.127$/);
  const b = new ChallengeManager(link);
  assert.deepEqual([b.from, b.holder, b.target], ['Gabino', 'Gabino', 127]);
  assert.equal(new ChallengeManager('https://x.es/?challenge=9&de=Ana').holder, 'Ana');
});

test('ranking del grupo: se acumula por la cadena, con la mejor marca de cada uno', () => {
  let link = new ChallengeManager('https://x.es/').url(127, 'Gabino');
  link = new ChallengeManager(link).url(90, 'María José');
  const c = new ChallengeManager(link);
  assert.equal(c.from, 'María José');
  assert.equal(c.holder, 'Gabino', 'la marca a batir sigue siendo de Gabino');
  const text = c.message({ meters: 140, name: 'Ñoño 2' });
  assert.ok(text.includes('1. Ñoño 2: 140 m') && text.includes('2. Gabino: 127 m') && text.includes('3. María José: 90 m'), text);
  const d = new ChallengeManager(text.split('\n').pop()!);
  assert.equal(d.target, 140);
  assert.deepEqual(d.group.map((e) => e.name), ['Ñoño 2', 'Gabino', 'María José']);
  assert.deepEqual(mergeRanking([{ name: 'ana', meters: 5 }], [{ name: 'Ana', meters: 9 }]), [{ name: 'ana', meters: 9 }]);
  d.message({ meters: 150, name: 'Ana' });
  assert.equal(new ChallengeManager(d.url(20, 'Ana')).group[0].meters, 150, 'una mala partida no borra la buena');
  for (const bad of ['___', '....', 'x.y', '<script>.5', 'a.-3', 'ana.99999999']) for (const e of ChallengeManager.parseGroup(bad)) assert.ok(e.meters > 0 && !/[<>]/.test(e.name), bad);
  let u = 'https://x.es/';
  for (let i = 0; i < 30; i++) u = new ChallengeManager(u).url(i + 1, `Persona ${i}`);
  assert.ok(new ChallengeManager(u).group.length <= 8 && u.length < 400, 'el enlace no crece sin fin');
});

test('varios jugadores en el mismo móvil: cada uno con su récord', () => {
  const m = new Map<string, string>([['juanete.record', '40'], ['juanete.nombre', 'Gabino']]); // datos de la versión anterior
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  const s = new ScoreManager(store);
  assert.equal(s.best, 40, 'conserva el récord antiguo');
  s.setName('Ana');
  assert.equal(s.best, 0);
  assert.equal(s.submit(30).isRecord, true);
  s.setName('GABINO');
  assert.equal(s.best, 40);
  // Gabino presta el móvil: Eva bate la marca y firma ella
  assert.equal(s.submit(70).isRecord, true);
  s.setName('Eva', 70);
  assert.deepEqual(new ScoreManager(store).friends(), [{ name: 'Eva', meters: 70 }, { name: 'GABINO', meters: 40 }, { name: 'Ana', meters: 30 }]);
  const n = new ScoreManager(new Map() as never);
  n.submit(12); n.setName('Leo', 12);
  assert.equal(n.best, 12, 'la marca sin nombre pasa a quien firma');
});
