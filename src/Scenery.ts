import type { Obstacle } from './ObstacleManager.ts';
import { OBSTACLE_NAMES } from './ObstacleManager.ts';
import { BACKDROPS, backdrop, door, lights, prop, sceneBall, sceneObstacle, THEMES } from './sceneArt.ts';
import { nearDoor, stageIndex, stageStart, type Scene } from './StageManager.ts';
import { DROP_FALL, HAZARD_LABELS } from './HazardManager.ts';
import { drawBall, drawDrop } from './hazardArt.ts';
import type { World } from './World.ts';
import { ellipse, INK, inked, poly, rrect, text, type Ctx } from './draw.ts';
import { clamp, damp } from './utils.ts';

const FAR = -0.34;   // borde de la acera pegado al seto
const NEAR = 0.3;    // bordillo
const DEPTH_Y = 0.3; // cuánto sube/baja el camino en las curvas
const SLOT = 3.3;    // ancho de cada edificio
const PARALLAX = 0.5;

interface Shop { name: string; wall: string; shade: string; awn: [string, string]; sign: string; kind: number }
const SHOPS: Shop[] = [
  { name: 'BAR PACO', wall: '#ffb35c', shade: '#ef9440', awn: ['#d62839', '#fff8e7'], sign: '#d62839', kind: 0 },
  { name: 'FARMACIA', wall: '#c9f0dc', shade: '#a5dcc0', awn: ['#19936f', '#eafff5'], sign: '#19936f', kind: 1 },
  { name: 'ORTOPEDIA', wall: '#ff9e94', shade: '#ee8076', awn: ['#3f6fd8', '#fff8e7'], sign: '#2f55ad', kind: 2 },
  { name: 'CHURROS', wall: '#ffe08a', shade: '#f3c95c', awn: ['#ff8c1a', '#fff8e7'], sign: '#b5521b', kind: 3 },
  { name: 'FRUTERÍA', wall: '#b9dcff', shade: '#95c3f2', awn: ['#5aa02c', '#f6ffe8'], sign: '#3d7a1c', kind: 4 },
  { name: 'PELUQUERÍA', wall: '#e5c6ff', shade: '#cda4f0', awn: ['#c2337f', '#fff0f8'], sign: '#8d2a8b', kind: 5 },
  { name: 'CALZADOS', wall: '#fff0d1', shade: '#efd7a5', awn: ['#8a4b2a', '#fff8e7'], sign: '#8a4b2a', kind: 6 },
];

const hash = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export interface Marker { x: number; label: string; color: string }

export class Scenery {
  W = 390;
  H = 844;
  ppm = 110;
  anchorX = 140;
  groundY = 560;
  baseY = 560;
  camX = 0;
  camH = 0;
  camD = 0;
  shake = 0;
  private sprites: HTMLCanvasElement[] = [];
  private indoor: Record<Exclude<Scene, 'street'>, HTMLCanvasElement[]> = { bar: [], concert: [], clinic: [], xmas: [], village: [] };
  private spriteKey = '';
  private dots: CanvasPattern | null = null;

  resize(W: number, H: number) {
    this.W = W;
    this.H = H;
    this.ppm = Math.min(W / 2.95, H * 0.158);
    this.anchorX = W * 0.35;
    this.baseY = this.groundY = H * 0.665;
  }

  /** Las fachadas se pintan una vez en memoria: por frame solo se copian. */
  buildSprites(dpr: number, force = false) {
    const res = Math.min(1.3, dpr) * this.ppm;
    const key = `${Math.round(res / 8)}`;
    if (key === this.spriteKey && !force) return;
    this.spriteKey = key;
    const paint = (fn: (c: Ctx) => void) => {
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(SLOT * res);
      cv.height = Math.ceil(5.9 * res);
      const c = cv.getContext('2d')!;
      c.scale(res, res);
      fn(c);
      return cv;
    };
    this.sprites = SHOPS.map((s, i) => paint((c) => facade(c, s, i)));
    for (const k of Object.keys(BACKDROPS) as (keyof typeof BACKDROPS)[]) this.indoor[k] = Array.from({ length: BACKDROPS[k] }, (_, i) => paint((c) => backdrop(c, k, i)));
    const d = document.createElement('canvas');
    d.width = d.height = 12;
    const dc = d.getContext('2d')!;
    dc.fillStyle = 'rgba(255,255,255,.28)';
    dc.beginPath();
    dc.arc(3, 3, 1.7, 0, 7);
    dc.arc(9, 9, 1.7, 0, 7);
    dc.fill();
    this.dots = dc.createPattern(d, 'repeat');
  }

  follow(w: World, dt: number, snap = false) {
    const x = w.physics.x;
    const r = snap ? 1e6 : 1;
    this.camX = snap ? x : damp(this.camX, x + w.physics.theta * 0.15, 9, dt);
    this.camH = damp(this.camH, w.terrain.height(x), 5 * r, dt);
    this.camD = damp(this.camD, w.terrain.depth(x), 4 * r, dt);
    this.shake = damp(this.shake, 0, 7, dt);
  }

  sx(x: number) { return this.anchorX + (x - this.camX) * this.ppm; }
  sy(w: World, x: number, off = 0) {
    const d = w.terrain.depth(x);
    return this.groundY + (-(w.terrain.height(x) - this.camH) + (d - this.camD * 0.6) * DEPTH_Y + off * (1 + d * 0.15)) * this.ppm;
  }

  /** Pinta cada escenario visible en su trozo de pantalla: al llegar a la puerta se ve entrar el siguiente. */
  draw(c: Ctx, w: World, markers: Marker[], t: number) {
    const left = stageIndex(this.camX - this.anchorX / this.ppm - 0.2);
    const right = stageIndex(this.camX + (this.W - this.anchorX) / this.ppm + 0.2);
    for (let i = left; i <= right; i++) {
      const a = i === left ? -20 : this.sx(stageStart(i));
      const b = i === right ? this.W + 20 : this.sx(stageStart(i + 1));
      c.save();
      c.beginPath();
      c.rect(a, -20, b - a, this.H + 40);
      c.clip();
      const scene = w.stages.at(i);
      if (scene === 'street') this.drawTown(c, t); else this.drawIndoors(c, scene, t);
      this.drawGround(c, w, markers, scene, t);
      c.restore();
    }
    for (let i = left + 1; i <= right; i++) this.at(c, w, stageStart(i), FAR, () => door(c, w.stages.at(i), t));
  }

  /** Baldosas de fondo con paralaje. */
  private tiles(c: Ctx, sprites: HTMLCanvasElement[], pick: (slot: number) => number) {
    const { ppm, W, H } = this;
    const off = this.camX * PARALLAX;
    const base = this.groundY - 0.2 * ppm + clamp(this.camH * 0.02, -0.1, 0.1) * ppm;
    const a = Math.floor((off - this.anchorX / ppm) / SLOT) - 1;
    const b = Math.ceil((off + (W - this.anchorX) / ppm) / SLOT);
    for (let s = a; s <= b; s++) {
      const sp = sprites[pick(s)];
      if (sp) c.drawImage(sp, this.anchorX + (s * SLOT - off) * ppm, base - 5.9 * ppm, SLOT * ppm + 0.6, 5.9 * ppm);
    }
    return { base, H };
  }

  private drawIndoors(c: Ctx, scene: Exclude<Scene, 'street'>, t: number) {
    c.fillStyle = { bar: '#b5523b', concert: '#1c1145', clinic: '#8fd8d2', xmas: '#a32638', village: '#7fd0f0' }[scene];
    c.fillRect(-20, -20, this.W + 40, this.H + 40);
    const set = this.indoor[scene];
    const { base } = this.tiles(c, set, (s) => ((s % set.length) + set.length) % set.length);
    c.fillStyle = THEMES[scene].back;
    c.fillRect(-20, base, this.W + 40, this.H);
    if (scene === 'concert') lights(c, this.W, this.H, t);
  }

  private drawTown(c: Ctx, t: number) {
    const { W, H } = this;
    const g = c.createLinearGradient(0, 0, 0, this.groundY);
    g.addColorStop(0, '#45bee8');
    g.addColorStop(1, '#fff0c7');
    c.fillStyle = g;
    c.fillRect(-20, -20, W + 40, this.groundY + 20);
    if (this.dots) { c.fillStyle = this.dots; c.fillRect(0, 0, W, H * 0.4); }
    // Sol de tebeo
    c.save();
    c.translate(W * 0.83, H * 0.2);
    c.rotate(t * 0.08);
    c.fillStyle = 'rgba(255,244,190,.5)';
    for (let r = 0; r < 12; r++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(-7, 40); c.lineTo(7, 40); c.lineTo(0, 62); c.fill(); }
    ellipse(c, 0, 0, 33, 33);
    inked(c, '#fff0a8', 3);
    c.restore();
    // Nubes
    for (let n = 0; n < 3; n++) {
      const cx = ((n * 210 + 60 - this.camX * 5 - t * 4) % (W + 220) + W + 220) % (W + 220) - 110;
      const cy = H * (0.1 + 0.075 * n);
      c.beginPath();
      c.arc(cx - 26, cy, 15, Math.PI * 0.5, Math.PI * 1.5);
      c.arc(cx - 6, cy - 14, 20, Math.PI, Math.PI * 1.9);
      c.arc(cx + 24, cy - 1, 16, Math.PI * 1.4, Math.PI * 0.5);
      c.closePath();
      inked(c, '#fffdf4', 2.5);
    }
    const { base } = this.tiles(c, this.sprites, (n) => (((n * 3 + (n % 2 ? 1 : 0)) % 7) + 7) % 7);
    c.fillStyle = THEMES.street.back;
    c.fillRect(-20, base, W + 40, H);
  }

  private drawGround(c: Ctx, w: World, markers: Marker[], scene: Scene, t: number) {
    const { W, H, ppm } = this;
    const th = THEMES[scene];
    const x0 = Math.floor(this.camX - this.anchorX / ppm - 0.6);
    const x1 = this.camX + (W - this.anchorX) / ppm + 0.6;
    const DX = 0.2;
    const line = (off: number, rev = false) => {
      const n = Math.ceil((x1 - x0) / DX);
      for (let j = 0; j <= n; j++) {
        const x = x0 + (rev ? n - j : j) * DX;
        c.lineTo(this.sx(x), this.sy(w, x, off));
      }
    };
    // Seto y murete, pegados al terreno: tapan la costura con el fondo en las cuestas
    c.beginPath();
    c.moveTo(this.sx(x0), H);
    const n = Math.ceil((x1 - x0) / DX);
    for (let j = 0; j <= n; j++) {
      const x = x0 + j * DX;
      c.lineTo(this.sx(x), this.sy(w, x, FAR - 0.5) + (th.wavy ? Math.sin(x * 9) * 0.03 + Math.sin(x * 23) * 0.02 : 0) * ppm);
    }
    c.lineTo(this.sx(x1), H);
    c.closePath();
    inked(c, th.hedge, 3);
    c.beginPath(); line(FAR - 0.2); c.lineTo(this.sx(x1), H); c.lineTo(this.sx(x0), H); c.closePath();
    inked(c, th.wall, 3);
    // Acera
    c.beginPath(); line(FAR); line(NEAR, true); c.closePath();
    inked(c, th.floor, 3);
    // Juntas de baldosa
    c.strokeStyle = th.joint;
    c.lineWidth = 2;
    c.beginPath();
    for (let x = Math.floor(x0 / 0.55) * 0.55; x < x1; x += 0.55) {
      c.moveTo(this.sx(x + 0.09), this.sy(w, x + 0.09, FAR + 0.02));
      c.lineTo(this.sx(x - 0.09), this.sy(w, x - 0.09, NEAR - 0.02));
    }
    c.stroke();
    for (const off of [-0.13, 0.08]) { c.beginPath(); line(off); c.stroke(); }
    // Bordillo: gris en recta, rojiblanco en las curvas
    for (let x = x0; x < x1; x += 0.5) {
      const cu = Math.abs(w.terrain.curve(x + 0.25));
      const red = Math.round(x * 2) % 2 === 0;
      c.beginPath();
      c.moveTo(this.sx(x), this.sy(w, x, NEAR));
      c.lineTo(this.sx(x + 0.5), this.sy(w, x + 0.5, NEAR));
      c.lineTo(this.sx(x + 0.5), this.sy(w, x + 0.5, NEAR + 0.16));
      c.lineTo(this.sx(x), this.sy(w, x, NEAR + 0.16));
      c.closePath();
      inked(c, cu > 0.1 ? (red ? '#e63946' : '#fff') : th.kerb[red ? 0 : 1], 2.5);
    }
    // Calzada
    c.beginPath(); line(NEAR + 0.16); c.lineTo(this.sx(x1), H + 4); c.lineTo(this.sx(x0), H + 4); c.closePath();
    inked(c, th.road, 3);
    c.fillStyle = th.dash;
    for (let x = Math.floor(x0 / 1.6) * 1.6; x < x1; x += 1.6) {
      const y = this.sy(w, x, 1.02);
      const y2 = this.sy(w, x + 0.8, 1.02);
      c.beginPath(); c.moveTo(this.sx(x), y); c.lineTo(this.sx(x + 0.8), y2); c.lineTo(this.sx(x + 0.75), y2 + 0.08 * ppm); c.lineTo(this.sx(x - 0.05), y + 0.08 * ppm); c.fill();
    }

    // Todo lo que va «de pie» en la acera
    for (let m = Math.max(10, Math.ceil(x0 / 10) * 10); m < x1; m += 10) this.at(c, w, m, NEAR - 0.09, () => text(c, `${m} m`, 0, 0, 0.17, scene === 'concert' || scene === 'xmas' ? 'rgba(255,255,255,.75)' : 'rgba(100,55,50,.65)'), true);
    for (let s = Math.floor(x0 / th.props) - 1; s * th.props < x1; s++) {
      const px = s * th.props + (scene === 'street' ? 2 + hash(s) * 1.2 : hash(s) * th.props * 0.35);
      if (nearDoor(px, 0.7, 0.7)) continue; // no tapar la puerta
      this.at(c, w, px, FAR, () => (scene === 'street' ? furniture(c, s) : prop(c, scene, s, t)));
    }
    w.terrain.segments.forEach((g, idx) => {
      if (g.x0 - 0.7 < x0 || g.x0 - 0.7 > x1) return;
      this.at(c, w, g.x0 - 0.7, FAR, () => roadSign(c, g.slope, g.curve, idx < 4));
    });
    for (const m of markers) if (m.x > x0 - 1 && m.x < x1 + 1) this.at(c, w, m.x, FAR + 0.05, () => flag(c, m));
    for (const o of w.obstacles.list) {
      if (o.x < x0 - 0.5 || o.x > x1 + 0.5) continue;
      const since = w.time - (o === w.lastTrip ? w.lastTripAt : -99);
      this.at(c, w, o.x, 0, () => { if (!sceneObstacle(c, o.scene, o.kind, o.dir, t, since)) obstacle(c, o, since); }, true);
    }
  }

  /** Sustos que no van pegados al cuerpo: lo que cae, el balón y el viento. */
  drawHazard(c: Ctx, w: World, t: number) {
    const h = w.hazards.current;
    if (!h) return;
    const p = w.physics;
    const after = h.t - h.warn;
    if (h.kind === 'drop') {
      if (after < 0) {
        const k = clamp(h.t / h.warn, 0, 1);
        this.at(c, w, h.x, 0, () => {
          // Diana en el suelo: ahí es donde NO hay que estar.
          c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 22);
          c.strokeStyle = '#d62839'; c.lineWidth = 0.05;
          ellipse(c, 0, 0.03, 0.55 - 0.25 * k, 0.15 - 0.06 * k); c.stroke();
          c.fillStyle = 'rgba(36,26,51,.4)'; ellipse(c, 0, 0.03, 0.26 * k, 0.07 * k); c.fill();
          c.globalAlpha = 1;
          const f = clamp((h.t - (h.warn - DROP_FALL)) / DROP_FALL, 0, 1);
          c.translate(0, -2.0 - 4.4 * (1 - f * f));
          c.rotate(h.skin === 'ham' ? f * 7 : Math.sin(f * 9) * 0.5);
          c.scale(1.25, 1.25);
          drawDrop(c, h.skin);
        });
      } else if (!h.hit && after < 0.16) this.at(c, w, h.x, 0, () => { c.translate(0, -2.0 + (after / 0.16) * 1.9); c.scale(1.25, 1.25); drawDrop(c, h.skin); });
      else if (h.hit && after < 0.6) this.at(c, w, h.x, 0, () => { c.translate(-h.dir * after * 2.6, -2.0 - after * 3.2 + after * after * 9); c.rotate(after * -12 * h.dir); c.scale(1.25, 1.25); drawDrop(c, h.skin); });
    } else if (h.kind === 'ball') {
      this.at(c, w, p.x, 0, () => {
        const s = after < 0 ? after * 4.2 * h.dir : -h.dir * after * 2.2;
        c.translate(s, after < 0 ? -1.05 - Math.abs(Math.sin(after * 6)) * 0.55 : -1.05 - after * 2.4 + after * after * 6);
        c.rotate(t * 11 * h.dir);
        c.scale(1.2, 1.2);
        if (!sceneBall(c, h.scene)) drawBall(c);
      });
    } else if (h.kind === 'gust' && after < h.hold) {
      const a = clamp(after < 0 ? 0.35 : Math.sin((after / h.hold) * Math.PI), 0, 1);
      c.save();
      c.globalAlpha = 0.25 + 0.7 * a;
      c.lineCap = 'round';
      for (let i = 0; i < 13; i++) {
        const sp = 340 + hash(i) * 380;
        const x = ((((h.dir * t * sp + hash(i + 9) * 900) % (this.W + 160)) + this.W + 160) % (this.W + 160)) - 80;
        const y = this.groundY - (0.15 + hash(i + 4) * 2.6) * this.ppm + Math.sin(t * 5 + i) * 8;
        c.beginPath(); c.moveTo(x - 38 * h.dir, y); c.quadraticCurveTo(x, y - 9, x + 32 * h.dir, y);
        c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
        if (i % 4 === 0) { ellipse(c, x, y + 16, 9, 4, t * 8 + i); inked(c, i % 8 ? '#ff8c1a' : '#7cc243', 2); }
      }
      c.restore();
    }
    if (after < 0) {
      const label = HAZARD_LABELS[h.scene][h.kind];
      const s = h.kind === 'drop' ? `▲ ${label} ▲` : h.dir > 0 ? `${label} ►` : `◄ ${label}`;
      c.save();
      c.translate(this.W / 2, this.baseY + 0.66 * this.ppm);
      const k = this.ppm * (1.15 + Math.sin(t * 20) * 0.05);
      c.scale(k, k);
      chip(c, 0, s, '#ff9e94');
      c.restore();
    }
  }

  /** Ejecuta fn con el origen en el suelo en x, en metros; tilt = siguiendo la pendiente. */
  at(c: Ctx, w: World, x: number, off: number, fn: () => void, tilt = false) {
    c.save();
    c.translate(this.sx(x), this.sy(w, x, off));
    const k = this.ppm * (1 + w.terrain.depth(x) * 0.1);
    c.scale(k, k);
    if (tilt) c.rotate(-Math.atan(w.terrain.slope(x)));
    fn();
    c.restore();
  }

  /** Aro de equilibrio: aguja = inclinación real; verde, ámbar y rojo = margen que queda. */
  drawGauge(c: Ctx, theta: number, limit: number, y: number) {
    const cx = this.W / 2;
    const r = 58;
    const a = (v: number) => -Math.PI / 2 + clamp(v / limit, -1, 1) * 1.15;
    c.save();
    c.lineCap = 'butt';
    const arc = (f: number, t: number, col: string, wd: number) => { c.beginPath(); c.arc(cx, y + r, r, a(f * limit), a(t * limit)); c.strokeStyle = col; c.lineWidth = wd; c.stroke(); };
    arc(-1.03, 1.03, INK, 19);
    arc(-1, 1, '#e63946', 13);
    arc(-0.68, 0.68, '#ffc42e', 13);
    arc(-0.32, 0.32, '#19b38a', 13);
    c.translate(cx, y + r);
    c.rotate(a(theta) + Math.PI / 2);
    poly(c, [-8, -r + 22, 8, -r + 22, 0, -r - 7]);
    inked(c, '#fff', 3);
    c.restore();
  }
}

function facade(c: Ctx, s: Shop, i: number) {
  const W = SLOT;
  const H = 5.9;
  const top = 0.25 + (i % 3) * 0.4;
  c.fillStyle = s.wall;
  c.fillRect(0, top, W, H - top);
  c.fillStyle = s.shade;
  c.fillRect(W - 0.28, top, 0.28, H - top);
  // Desconchones con ladrillo
  c.fillStyle = s.shade;
  for (let k = 0; k < 5; k++) c.fillRect(0.12 + hash(i * 9 + k) * 2.5, top + 0.3 + hash(i * 5 + k) * 3, 0.2, 0.08);
  c.strokeStyle = INK;
  c.lineWidth = 0.035;
  c.strokeRect(0, top, W, H - top + 1);
  // Cornisa
  c.beginPath(); c.rect(-0.02, top - 0.06, W + 0.04, 0.17); inked(c, '#fff8e7');
  // Dos plantas de balcones
  for (let f = 0; f < 2; f++) {
    const y = top + 0.4 + f * 1.55;
    if (y > 3) break;
    for (let q = 0; q < 2; q++) {
      const x = 0.42 + q * 1.4;
      const open = hash(i * 13 + f * 3 + q) > 0.5;
      c.beginPath(); c.rect(x, y, 0.85, 1.0); inked(c, open ? '#4a3f66' : '#3a7d6e', 0.03);
      if (open) {
        c.fillStyle = '#fff3dc'; c.fillRect(x + 0.03, y + 0.03, 0.2, 0.94); c.fillRect(x + 0.62, y + 0.03, 0.2, 0.94);
        if (hash(i * 31 + f + q) > 0.45) neighbour(c, x + 0.43, y + 0.62, i + q);
      } else {
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.025; c.beginPath();
        for (let l = 1; l < 9; l++) { c.moveTo(x + 0.04, y + l * 0.11); c.lineTo(x + 0.81, y + l * 0.11); }
        c.stroke();
      }
      // Barandilla
      c.strokeStyle = INK; c.lineWidth = 0.028; c.beginPath();
      for (let b = 0; b <= 8; b++) { c.moveTo(x - 0.1 + b * 0.131, y + 0.66); c.lineTo(x - 0.1 + b * 0.131, y + 1.05); }
      c.moveTo(x - 0.12, y + 0.66); c.lineTo(x + 0.97, y + 0.66);
      c.stroke();
      c.beginPath(); c.rect(x - 0.13, y + 1.04, 1.11, 0.08); inked(c, '#fff8e7', 0.026);
      if ((i + f + q) % 2) for (let m = 0; m < 3; m++) { ellipse(c, x + 0.08 + m * 0.32, y + 0.64, 0.11, 0.09); inked(c, m % 2 ? '#ff5d8f' : '#e63946', 0.02); }
    }
    if ((i + f) % 3 === 0) laundry(c, 0.35, y + 1.18);
  }
  // Tienda
  c.beginPath(); c.rect(0.16, 4.18, W - 0.32, H - 4.18); inked(c, '#fff3dc');
  c.beginPath(); c.rect(0.3, 4.5, 1.6, 1.0); inked(c, '#9fe3ff');
  c.fillStyle = 'rgba(255,255,255,.55)';
  poly(c, [0.5, 4.52, 0.8, 4.52, 0.5, 5.4, 0.34, 5.4]); c.fill();
  c.beginPath(); c.rect(2.15, 4.5, 0.75, 1.4); inked(c, s.sign);
  c.beginPath(); c.rect(2.26, 4.62, 0.53, 0.62); inked(c, '#9fe3ff', 0.025);
  showcase(c, s.kind);
  // Toldo a rayas
  const n = 8;
  const sw = (W - 0.2) / n;
  for (let k = 0; k < n; k++) {
    const x = 0.1 + k * sw;
    c.beginPath();
    c.moveTo(x, 4.22); c.lineTo(x + sw, 4.22); c.lineTo(x + sw, 4.52);
    c.quadraticCurveTo(x + sw / 2, 4.7, x, 4.52);
    c.closePath();
    inked(c, s.awn[k % 2], 0.028);
  }
  rrect(c, 0.22, 3.72, W - 0.44, 0.48, 0.06); inked(c, s.sign);
  text(c, s.name, W / 2, 3.97, s.name.length > 8 ? 0.29 : 0.34, '#fff8e7');
}

function neighbour(c: Ctx, x: number, y: number, i: number) {
  ellipse(c, x, y, 0.17, 0.19); inked(c, '#f6b88f', 0.025);
  c.beginPath(); c.arc(x, y - 0.06, 0.18, Math.PI, 0); c.closePath(); inked(c, i % 2 ? '#d9d4e3' : '#7a3b2e', 0.025);
  ellipse(c, x, y - 0.25, 0.08, 0.07); inked(c, i % 2 ? '#d9d4e3' : '#7a3b2e', 0.025);
  c.fillStyle = INK;
  ellipse(c, x - 0.055, y + 0.01, 0.018, 0.024); c.fill();
  ellipse(c, x + 0.055, y + 0.01, 0.018, 0.024); c.fill();
  ellipse(c, x, y + 0.095, 0.035, 0.04); c.fillStyle = '#7a1626'; c.fill();
}

function laundry(c: Ctx, x: number, y: number) {
  c.strokeStyle = INK; c.lineWidth = 0.018; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.2, y + 0.1, x + 2.4, y); c.stroke();
  const cols = ['#fff', '#ff5d8f', '#ffc42e', '#3f6fd8', '#fff'];
  cols.forEach((col, k) => {
    const lx = x + 0.2 + k * 0.44;
    if (k % 2) poly(c, [lx, y + 0.05, lx + 0.26, y + 0.05, lx + 0.28, y + 0.34, lx + 0.16, y + 0.34, lx + 0.13, y + 0.16, lx + 0.1, y + 0.34, lx - 0.02, y + 0.34]);
    else poly(c, [lx - 0.06, y + 0.04, lx + 0.3, y + 0.04, lx + 0.32, y + 0.14, lx + 0.23, y + 0.14, lx + 0.23, y + 0.36, lx + 0.02, y + 0.36, lx + 0.02, y + 0.14, lx - 0.08, y + 0.14]);
    inked(c, col, 0.022);
  });
}

function showcase(c: Ctx, kind: number) {
  const y = 5.42;
  if (kind === 0) for (let k = 0; k < 3; k++) { // jamones
    const x = 0.6 + k * 0.45; ellipse(c, x, 4.98, 0.1, 0.2, 0.25); inked(c, '#b5423c', 0.025); c.strokeStyle = INK; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x + 0.05, 4.8); c.lineTo(x + 0.1, 4.6); c.stroke();
  } else if (kind === 1) { c.beginPath(); c.rect(0.98, 4.72, 0.22, 0.64); c.rect(0.77, 4.93, 0.64, 0.22); c.fillStyle = '#19b38a'; c.fill(); }
  else if (kind === 2 || kind === 6) for (let k = 0; k < 3; k++) {
    const x = 0.55 + k * 0.48; c.beginPath(); c.moveTo(x - 0.1, y - 0.34); c.lineTo(x + 0.03, y - 0.34); c.lineTo(x + 0.05, y - 0.15); c.quadraticCurveTo(x + 0.26, y - 0.12, x + 0.25, y); c.lineTo(x - 0.1, y); c.closePath(); inked(c, kind === 2 ? '#fffdf4' : ['#8a4b2a', '#e63946', '#241a33'][k], 0.025);
  } else if (kind === 3) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0.65 + k * 0.45, 5.2, 0.14, 0, 7); c.strokeStyle = INK; c.lineWidth = 0.12; c.stroke(); c.strokeStyle = '#e9a23b'; c.lineWidth = 0.07; c.stroke(); }
  else if (kind === 4) for (let k = 0; k < 9; k++) { ellipse(c, 0.46 + (k % 5) * 0.31 + (k > 4 ? 0.15 : 0), k > 4 ? 5.12 : 5.33, 0.14, 0.14); inked(c, ['#ff8c1a', '#e63946', '#7cc243'][k % 3], 0.024); }
  else { c.beginPath(); c.rect(1.0, 4.68, 0.2, 0.66); inked(c, '#fff', 0.025); c.save(); c.clip(); c.strokeStyle = '#e63946'; c.lineWidth = 0.07; c.beginPath(); for (let k = 0; k < 6; k++) { c.moveTo(0.95, 4.85 + k * 0.17); c.lineTo(1.25, 4.65 + k * 0.17); } c.stroke(); c.restore(); }
}

function furniture(c: Ctx, s: number) {
  const k = Math.floor(hash(s + 50) * 4);
  if (k === 0) { // farola
    c.beginPath(); c.rect(-0.035, -2.5, 0.07, 2.5); inked(c, '#2b6d62', 0.03);
    c.beginPath(); c.rect(-0.09, -0.3, 0.18, 0.3); inked(c, '#2b6d62', 0.03);
    poly(c, [-0.1, -2.5, 0.1, -2.5, 0.17, -2.85, -0.17, -2.85]); inked(c, '#fff0a8', 0.03);
    poly(c, [-0.2, -2.85, 0.2, -2.85, 0, -3.0]); inked(c, '#2b6d62', 0.03);
  } else if (k === 1) { // naranjo
    c.beginPath(); c.rect(-0.06, -1.1, 0.12, 1.1); inked(c, '#8a4b2a', 0.03);
    c.beginPath(); c.arc(-0.32, -1.35, 0.32, 1.8, 4.6); c.arc(0, -1.75, 0.38, 3.5, 6); c.arc(0.33, -1.35, 0.32, 4.9, 1.4); c.closePath(); inked(c, '#39b54a', 0.035);
    for (const [x, y] of [[-0.3, -1.4], [0.05, -1.72], [0.3, -1.3], [-0.03, -1.3]]) { ellipse(c, x, y, 0.07, 0.07); inked(c, '#ff8c1a', 0.02); }
  } else if (k === 2) { // banco
    for (const x of [-0.45, 0.4]) { c.beginPath(); c.rect(x, -0.35, 0.06, 0.35); inked(c, INK, 0.02); }
    for (const y of [-0.42, -0.62, -0.78]) { rrect(c, -0.6, y, 1.2, 0.11, 0.03); inked(c, '#d1662f', 0.028); }
  } else { // papelera
    poly(c, [-0.17, -0.55, 0.17, -0.55, 0.13, 0, -0.13, 0]); inked(c, '#19936f', 0.03);
    rrect(c, -0.2, -0.62, 0.4, 0.1, 0.03); inked(c, '#19936f', 0.03);
  }
}

/** La flecha de la señal indica hacia dónde te va a empujar el tramo. */
function roadSign(c: Ctx, slope: number, curve: number, label: boolean) {
  c.beginPath(); c.rect(-0.03, -1.6, 0.06, 1.6); inked(c, '#cfd3dc', 0.028);
  c.save();
  c.translate(0, -1.75);
  poly(c, [0, -0.36, 0.38, 0.28, -0.38, 0.28]); inked(c, '#e63946', 0.045);
  poly(c, [0, -0.21, 0.25, 0.2, -0.25, 0.2]); c.fillStyle = '#fff8e7'; c.fill();
  c.fillStyle = INK;
  if (curve) {
    const d = Math.sign(curve);
    c.strokeStyle = INK; c.lineWidth = 0.055; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(-0.07 * d, 0.18); c.quadraticCurveTo(-0.07 * d, 0.04, 0.05 * d, 0.03); c.stroke();
    poly(c, [0.04 * d, -0.05, 0.16 * d, 0.03, 0.04 * d, 0.11]); c.fill();
  } else {
    if (slope > 0) poly(c, [-0.17, 0.16, 0.17, 0.16, 0.12, -0.03]); else poly(c, [-0.17, 0.16, 0.17, 0.16, -0.12, -0.03]);
    c.fill();
  }
  c.restore();
  if (label) {
    const push = curve ? Math.sign(curve) : -Math.sign(slope);
    const name = curve ? 'CURVA' : slope > 0 ? 'SUBIDA' : 'BAJADA';
    chip(c, -1.22, push > 0 ? `${name} ►` : `◄ ${name}`);
  }
}

function chip(c: Ctx, y: number, s: string, bg = '#ffe14d') {
  const w = s.length * 0.115 + 0.16;
  rrect(c, -w / 2, y - 0.13, w, 0.26, 0.05);
  inked(c, bg, 0.03);
  text(c, s, 0, y + 0.012, 0.14, INK);
}

function flag(c: Ctx, m: Marker) {
  c.beginPath(); c.rect(-0.035, -2.35, 0.07, 2.35); inked(c, '#fff8e7', 0.03);
  const w = m.label.length * 0.125 + 0.3;
  poly(c, [0.03, -2.35, w, -2.35, w - 0.14, -2.13, w, -1.91, 0.03, -1.91]);
  inked(c, m.color, 0.035);
  text(c, m.label, w / 2 - 0.03, -2.12, 0.165, '#fff');
}

function obstacle(c: Ctx, o: Obstacle, since: number) {
  const h = o.width / 2;
  switch (o.kind) {
    case 'pothole':
      ellipse(c, 0, 0.02, h + 0.04, 0.15); inked(c, '#8a6a58', 0.03);
      ellipse(c, 0.02, 0.05, h - 0.05, 0.1); c.fillStyle = '#4a3444'; c.fill();
      c.strokeStyle = INK; c.lineWidth = 0.02; c.beginPath(); c.moveTo(h, 0.02); c.lineTo(h + 0.13, -0.05); c.lineTo(h + 0.2, 0.01); c.moveTo(-h, 0.05); c.lineTo(-h - 0.14, 0.1); c.stroke();
      break;
    case 'tile': {
      const wob = since < 0.8 ? Math.sin(since * 30) * 0.12 * (1 - since / 0.8) : 0;
      ellipse(c, 0, 0.05, h, 0.12); c.fillStyle = '#7b5a4c'; c.fill();
      c.save(); c.rotate(o.dir * 0.2 + wob);
      poly(c, [-h + 0.08, -0.13, h + 0.04, -0.13, h - 0.06, 0.08, -h - 0.04, 0.08]); inked(c, '#ff9e7a', 0.032);
      poly(c, [-h - 0.04, 0.08, h - 0.06, 0.08, h - 0.06, 0.13, -h - 0.04, 0.13]); inked(c, '#c96a4c', 0.026);
      c.restore();
      break;
    }
    case 'curb':
      poly(c, [-h, -0.2, h, -0.24, h, 0.18, -h, 0.2]); inked(c, '#cfc6d6', 0.035);
      poly(c, [-h, -0.05, -h + 0.12, -0.06, -h + 0.12, 0.19, -h, 0.2]); inked(c, '#ffc42e', 0.026);
      break;
    case 'bump':
      c.strokeStyle = INK; c.lineWidth = 0.17; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-h, 0.08); c.quadraticCurveTo(-0.1, -0.22, 0.05, 0.03); c.quadraticCurveTo(0.18, -0.13, h, 0.12); c.stroke();
      c.strokeStyle = '#9a5b34'; c.lineWidth = 0.105; c.stroke();
      break;
    case 'banana':
      if (since > 0.02 && since < 90) { c.translate(Math.min(1.1, since * 3), -Math.max(0, Math.sin(Math.min(1, since * 2.2) * Math.PI)) * 0.6); c.rotate(since < 0.5 ? since * 14 : 0); }
      for (const a of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, -0.17); c.quadraticCurveTo(a * 0.24 - 0.05, -0.12, a * 0.2, 0.08); c.quadraticCurveTo(a * 0.12 + 0.05, -0.02, 0.04, -0.13); c.closePath(); inked(c, a ? '#ffd60a' : '#ffe96b', 0.028); }
      c.beginPath(); c.rect(-0.02, -0.25, 0.05, 0.09); inked(c, '#8a6a1c', 0.02);
      break;
  }
}

/** Aviso flotante sobre el próximo obstáculo: nombre y hacia dónde te tira. maxX: borde visible, en metros. */
export function obstacleLabel(c: Ctx, o: Obstacle, t: number, full: boolean, maxX: number) {
  const y = -0.62 + Math.sin(t * 7) * 0.03;
  const half = full ? (OBSTACLE_NAMES[o.scene][o.kind].length + 2) * 0.0575 + 0.12 : 0.18;
  c.translate(Math.min(0, maxX - half), 0);
  const arrow = o.dir > 0 ? '►' : '◄';
  // El nombre va en la calzada, donde no tapa a nadie.
  if (full) chip(c, 0.66, o.dir > 0 ? `${OBSTACLE_NAMES[o.scene][o.kind]} ${arrow}` : `${arrow} ${OBSTACLE_NAMES[o.scene][o.kind]}`);
  else { ellipse(c, 0, y, 0.14, 0.14); inked(c, '#ffe14d', 0.03); text(c, arrow, 0, y + 0.01, 0.15, INK); }
}
